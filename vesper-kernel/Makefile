# Vesper Bare-Metal Microkernel — Build System
# Compiles with standard x86 GCC + GNU Binutils (zero external dependencies)

CC      := gcc
AS      := as
LD      := ld
OBJCOPY := objcopy

CFLAGS  := -m32 -march=i686 -mno-mmx -mno-sse -mno-sse2 -ffreestanding -nostdlib -fno-builtin \
           -fno-stack-protector -fno-pie -fno-pic -fno-asynchronous-unwind-tables -O2 -Wall -Wextra
ASFLAGS := --32

OUT     := out
IMG     := $(OUT)/vesper-baremetal-0.1-x86.img
ELF     := $(OUT)/vesper-kernel.elf
KERNEL_MAX_BYTES := 32768   # 64 sectors * 512 bytes (matches mbr.S KERNEL_SECTORS)
IMG_SIZE_BYTES   := 1474560 # Standard 1.44 MB raw disk/floppy/USB image (2880 sectors)

.PHONY: all clean verify

all: $(IMG) $(ELF) verify

$(OUT):
	mkdir -p $(OUT)

$(OUT)/mbr.o: boot/mbr.S | $(OUT)
	$(AS) $(ASFLAGS) $< -o $@

$(OUT)/mbr.bin: $(OUT)/mbr.o
	$(LD) -m elf_i386 -Ttext 0x7C00 --oformat binary $< -o $@

$(OUT)/entry-raw.o: boot/entry-raw.S | $(OUT)
	$(AS) $(ASFLAGS) $< -o $@

$(OUT)/multiboot.o: boot/multiboot.S | $(OUT)
	$(AS) $(ASFLAGS) $< -o $@

$(OUT)/kernel.o: kernel/kernel.c kernel/io.h | $(OUT)
	$(CC) $(CFLAGS) -c $< -o $@

$(OUT)/kernel-raw.bin: $(OUT)/entry-raw.o $(OUT)/kernel.o linker-raw.ld
	$(LD) -m elf_i386 -T linker-raw.ld --oformat binary $(OUT)/entry-raw.o $(OUT)/kernel.o -o $@

$(IMG): $(OUT)/mbr.bin $(OUT)/kernel-raw.bin
	python3 -c 'import sys, os; \
		mbr = open("$(OUT)/mbr.bin", "rb").read(); \
		kern = open("$(OUT)/kernel-raw.bin", "rb").read(); \
		assert len(mbr) == 512, f"MBR must be 512 bytes, got {len(mbr)}"; \
		assert mbr[510:512] == b"\x55\xaa", "Missing 0x55AA boot signature"; \
		assert len(kern) <= $(KERNEL_MAX_BYTES), f"Kernel {len(kern)} B exceeds $(KERNEL_MAX_BYTES) B MBR load budget"; \
		img = bytearray($(IMG_SIZE_BYTES)); \
		img[0:512] = mbr; \
		img[512:512+len(kern)] = kern; \
		open("$(IMG)", "wb").write(img); \
		print(f"[vesper-kernel] Built $(IMG): MBR=512 B, kernel={len(kern)} B / $(KERNEL_MAX_BYTES) B, image={len(img)} B")'

$(ELF): $(OUT)/multiboot.o $(OUT)/kernel.o linker-mb.ld
	$(LD) -m elf_i386 -z noexecstack -T linker-mb.ld $(OUT)/multiboot.o $(OUT)/kernel.o -o $@
	@ls -lh $@

verify: $(IMG) $(ELF)
	python3 -c 'import struct; \
		img = open("$(IMG)", "rb").read(); \
		assert len(img) == $(IMG_SIZE_BYTES); \
		assert img[510:512] == b"\x55\xaa"; \
		elf = open("$(ELF)", "rb").read(); \
		assert elf[:4] == b"\x7fELF", "Invalid ELF magic"; \
		mb1 = elf.find(struct.pack("<I", 0x1BADB002)); \
		assert 0 <= mb1 < 8192, "Multiboot1 header not in first 8 KiB"; \
		m, f, c = struct.unpack_from("<III", elf, mb1); \
		assert (m + f + c) & 0xFFFFFFFF == 0, "Bad Multiboot1 checksum"; \
		mb2 = elf.find(struct.pack("<I", 0xE85250D6)); \
		assert 0 <= mb2 < 32768 and mb2 % 8 == 0, "Multiboot2 header missing/unaligned"; \
		m2, a2, l2, c2 = struct.unpack_from("<IIII", elf, mb2); \
		assert (m2 + a2 + l2 + c2) & 0xFFFFFFFF == 0, "Bad Multiboot2 checksum"; \
		print(f"[vesper-kernel] Verified: MBR=0x55AA OK, MB1@0x{mb1:x} OK, MB2@0x{mb2:x} OK")'

clean:
	rm -rf $(OUT)

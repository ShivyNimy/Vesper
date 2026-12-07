# Vesper Bare-Metal Microkernel (`0.1.0-alpha`)

A **100% independent** x86 (32-bit protected mode) operating system kernel and Stage-1 BIOS MBR bootloader written from scratch in GAS Assembly + freestanding C — **zero Linux, zero Debian, zero Windows, zero third-party dependencies**.

## Honest Scope
- **What it IS:** A real, bootable OS binary that boots on a blank x86 BIOS machine, VirtualBox, VMware, or QEMU with no existing OS. Includes VGA 80×25 color console, COM1 serial driver, `CPUID` hardware probe, CMOS RTC clock, in-memory `VesperFS` RAMFS, bump heap allocator, PS/2 keyboard driver, PIT PC-speaker beep, ACPI/8042 reboot & poweroff, and an interactive `vesper#` shell.
- **What it is NOT (yet):** It cannot run GUI desktops, browsers, Linux Flatpaks, Windows `.exe` apps, or Android `.apk` Play Store apps. For the full desktop OS with **Vesper Store** (Linux + Windows + Android apps), build the standalone Linux-based ISO inside `../os-builder/`.

## Build
```bash
cd vesper-kernel
make
```
Outputs:
- `out/vesper-baremetal-0.1-x86.img` — 1.44 MB raw bootable BIOS disk image (supports both LBA `INT 13h AH=42h` USB/HDD and CHS floppy fallback).
- `out/vesper-kernel.elf` — Multiboot1 + Multiboot2 ELF32 kernel for GRUB2 or `qemu -kernel`.

## Boot & Test
```bash
# Boot the standalone raw disk image in QEMU (GUI window):
qemu-system-x86_64 -drive format=raw,file=out/vesper-baremetal-0.1-x86.img

# Boot headless over COM1 serial console:
qemu-system-x86_64 -nographic -drive format=raw,file=out/vesper-baremetal-0.1-x86.img

# Boot the Multiboot ELF kernel directly:
qemu-system-x86_64 -kernel out/vesper-kernel.elf -m 256M

# Flash onto a real USB stick (BIOS / Legacy CSM boot — replace /dev/sdX carefully!):
sudo dd if=out/vesper-baremetal-0.1-x86.img of=/dev/sdX bs=512 status=progress && sync
```

/*
 * Vesper Bare-Metal Microkernel — Stage 1 x86 BIOS MBR Bootloader (512 bytes)
 * Supports BOTH:
 *   • BIOS LBA Extended Read (INT 13h AH=42h) — USB flash drives, HDDs, QEMU -drive
 *   • BIOS CHS Sector Read   (INT 13h AH=02h) — Legacy 1.44 MB floppy fallback
 * Switches CPU from 16-bit Real Mode to 32-bit Protected Mode and enters kernel at 0x10000.
 */

.code16
.section .text
.globl _start

.set KERNEL_LOAD_SEG,  0x1000      /* Linear address 0x00010000 */
.set KERNEL_LOAD_OFF,  0x0000
.set KERNEL_LINEAR,    0x00010000
.set KERNEL_SECTORS,   64          /* 64 * 512 = 32 KiB kernel payload (fits inside one 64 KiB segment) */

_start:
    cli
    xorw %ax, %ax
    movw %ax, %ds
    movw %ax, %es
    movw %ax, %ss
    movw $0x7C00, %sp
    cld
    sti

    /* Save BIOS boot drive number (DL) */
    movb %dl, boot_drive

    /* Clear screen / set 80x25 color text mode 0x03 */
    movw $0x0003, %ax
    int $0x10

    /* Print early boot message */
    movw $msg_boot, %si
    call print_str

    /* Check if BIOS supports LBA Extended Read (INT 13h AH=41h) */
    movb boot_drive, %dl
    movb $0x41, %ah
    movw $0x55AA, %bx
    int $0x13
    jc load_chs
    cmpw $0xAA55, %bx
    jne load_chs
    testw $1, %cx
    jz load_chs

load_lba:
    movw $dap, %si
    movb boot_drive, %dl
    movb $0x42, %ah
    int $0x13
    jnc load_ok

load_chs:
    /* Reset disk controller first */
    xorw %ax, %ax
    movb boot_drive, %dl
    int $0x13

    /* Read KERNEL_SECTORS starting from LBA 1 using 1.44MB CHS geometry (18 spt, 2 heads) */
    movw $KERNEL_LOAD_SEG, %ax
    movw %ax, %es
    xorw %bx, %bx                  /* ES:BX = 0x1000:0x0000 */
    movw $1, %di                   /* current LBA = 1 */
    movw $KERNEL_SECTORS, %bp      /* sectors remaining */

chs_loop:
    movw %di, %ax
    xorw %dx, %dx
    movw $18, %cx
    divw %cx                       /* AX = LBA / 18, DX = LBA % 18 */
    incb %dl                       /* sector = (LBA % 18) + 1 (1..18) */
    movb %dl, %cl                  /* CL = sector */
    xorw %dx, %dx
    movw $2, %si
    divw %si                       /* AX = cylinder, DX = head (0..1) */
    movb %al, %ch                  /* CH = cylinder low 8 bits */
    shlb $6, %ah
    orb %ah, %cl                   /* CL[7:6] = cylinder high 2 bits */
    movb %dl, %dh                  /* DH = head */
    movb boot_drive, %dl           /* DL = drive */

    movw $0x0201, %ax              /* AH=02h read, AL=1 sector */
    int $0x13
    jc disk_error

    addw $512, %bx
    incw %di
    decw %bp
    jnz chs_loop

    xorw %ax, %ax
    movw %ax, %es

load_ok:
    movw $msg_ok, %si
    call print_str

    /* Enable A20 gate via BIOS first, then Fast A20 (port 0x92) */
    movw $0x2401, %ax
    int $0x15
    inb $0x92, %al
    orb $0x02, %al
    andb $0xFE, %al                /* never assert system reset bit 0 */
    outb %al, $0x92

    /* Enter 32-bit Protected Mode */
    cli
    lgdt gdt_descriptor
    movl %cr0, %eax
    orl $0x1, %eax
    movl %eax, %cr0
    ljmp $0x08, $pm_entry

disk_error:
    movw $msg_err, %si
    call print_str
halt16:
    cli
    hlt
    jmp halt16

print_str:
    lodsb
    testb %al, %al
    jz print_done
    movb $0x0E, %ah
    movw $0x0007, %bx
    int $0x10
    jmp print_str
print_done:
    ret

.code32
pm_entry:
    movw $0x10, %ax
    movw %ax, %ds
    movw %ax, %es
    movw %ax, %fs
    movw %ax, %gs
    movw %ax, %ss
    movl $0x00090000, %esp
    movl $0x00090000, %ebp

    /* Pass 0x56455350 ('VESP') magic indicating direct Vesper MBR boot */
    movl $0x56455350, %eax
    xorl %ebx, %ebx
    movl $KERNEL_LINEAR, %ecx
    call *%ecx

pm_halt:
    cli
    hlt
    jmp pm_halt

/* Data */
boot_drive: .byte 0
msg_boot:   .asciz "Vesper OS 0.1 Bootloader (MBR) -> Loading kernel... "
msg_ok:     .asciz "OK\r\n"
msg_err:    .asciz "DISK READ ERROR\r\n"

.align 4
dap:
    .byte 0x10                     /* size of packet (16 bytes) */
    .byte 0x00                     /* reserved */
    .word KERNEL_SECTORS           /* sector count */
    .word KERNEL_LOAD_OFF          /* offset */
    .word KERNEL_LOAD_SEG          /* segment */
    .quad 1                        /* starting LBA = 1 (sector right after MBR) */

.align 8
gdt_start:
    .quad 0x0000000000000000       /* 0x00: Null descriptor */
    .quad 0x00CF9A000000FFFF       /* 0x08: 32-bit Code (base 0, limit 4 GiB, RX) */
    .quad 0x00CF92000000FFFF       /* 0x10: 32-bit Data (base 0, limit 4 GiB, RW) */
gdt_end:

gdt_descriptor:
    .word gdt_end - gdt_start - 1
    .long gdt_start

/* Pad to 510 bytes and emit BIOS boot signature 0x55AA */
.org 510
.word 0xAA55

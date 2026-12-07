/*
 * Multiboot1 + Multiboot2 entry point for GRUB2 and `qemu-system-x86_64 -kernel vesper-kernel.elf`.
 */
.code32

.set MB1_MAGIC,    0x1BADB002
.set MB1_FLAGS,    0x00000003      /* page align + memory info */
.set MB1_CHECKSUM, -(MB1_MAGIC + MB1_FLAGS)

.set MB2_MAGIC,    0xE85250D6
.set MB2_ARCH,     0               /* i386 protected mode */
.set MB2_LENGTH,   (mb2_end - mb2_start)
.set MB2_CHECKSUM, -(MB2_MAGIC + MB2_ARCH + MB2_LENGTH)

.section .multiboot, "a"
.align 4
mb1_start:
    .long MB1_MAGIC
    .long MB1_FLAGS
    .long MB1_CHECKSUM

.align 8
mb2_start:
    .long MB2_MAGIC
    .long MB2_ARCH
    .long MB2_LENGTH
    .long MB2_CHECKSUM
    /* End tag (type=0, flags=0, size=8) */
    .word 0
    .word 0
    .long 8
mb2_end:

.section .bss
.align 16
stack_bottom:
    .skip 16384                    /* 16 KiB kernel stack */
stack_top:

.section .text.entry, "ax"
.globl _start
.extern kernel_main

_start:
    cli
    movl $stack_top, %esp
    movl $stack_top, %ebp

    /* Push Multiboot info pointer (EBX) and magic (EAX) */
    pushl %ebx
    pushl %eax
    call kernel_main
    addl $8, %esp

.hang:
    cli
    hlt
    jmp .hang

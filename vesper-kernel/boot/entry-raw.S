/*
 * Direct raw-binary entry point loaded at 0x00010000 by Vesper MBR bootloader.
 * Zeros .bss and calls C kernel_main(magic, mbi).
 */
.code32
.section .text.entry, "ax"
.globl _raw_entry
.extern __bss_start
.extern __bss_end
.extern kernel_main

_raw_entry:
    /* Preserve boot magic (EAX) and info pointer (EBX) */
    movl %eax, %esi
    movl %ebx, %edi

    /* Clear .bss section */
    movl $__bss_start, %edx
    movl $__bss_end, %ecx
    subl %edx, %ecx
    xorl %eax, %eax
    pushl %edi
    movl %edx, %edi
    cld
    rep stosb
    popl %edi

    /* Call kernel_main(uint32_t magic, uint32_t mbi) */
    pushl %edi
    pushl %esi
    call kernel_main
    addl $8, %esp

.hang:
    cli
    hlt
    jmp .hang

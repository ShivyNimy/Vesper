/*
 * Vesper Microkernel 0.1-alpha ("Twilight Bare-Metal")
 * 100% independent freestanding x86 32-bit OS kernel — ZERO Linux, ZERO Debian,
 * ZERO Windows, ZERO external libraries.
 *
 * Includes:
 *   • VGA 80x25 color console driver (0xB8000) + hardware cursor & scrolling
 *   • Serial COM1 UART driver (0x3F8, 115200 8N1) for headless & QEMU tests
 *   • Real x86 CPUID vendor / brand / feature probe
 *   • CMOS RTC hardware clock driver (0x70 / 0x71)
 *   • Multiboot1 memory map reader + internal bump heap allocator
 *   • In-memory VesperFS (ls, cat, touch, write, rm)
 *   • PS/2 Scancode Set 1 keyboard driver (Shift + CapsLock)
 *   • PC Speaker PIT timer beep + 8042 reboot + ACPI/QEMU shutdown
 *   • Interactive bare-metal shell (`vesper#`)
 */

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include "io.h"

#define VESPER_VERSION "0.1.0-alpha"
#define VESPER_MBR_MAGIC 0x56455350U
#define MB1_BOOT_MAGIC   0x2BADB002U
#define MB2_BOOT_MAGIC   0x36D76289U

/* ───────────────────────── Minimal string / mem helpers ───────────────────────── */
static size_t kstrlen(const char *s) {
    size_t n = 0;
    while (s[n]) n++;
    return n;
}

static int kstrcmp(const char *a, const char *b) {
    while (*a && (*a == *b)) { a++; b++; }
    return (unsigned char)*a - (unsigned char)*b;
}

static int kstrncmp(const char *a, const char *b, size_t n) {
    for (size_t i = 0; i < n; i++) {
        if (a[i] != b[i] || a[i] == '\0') return (unsigned char)a[i] - (unsigned char)b[i];
    }
    return 0;
}

static void kstrcpy(char *dst, const char *src, size_t max_len) {
    if (max_len == 0) return;
    size_t i = 0;
    while (i + 1 < max_len && src[i]) {
        dst[i] = src[i];
        i++;
    }
    dst[i] = '\0';
}

static void kmemset(void *ptr, uint8_t val, size_t n) {
    uint8_t *p = (uint8_t *)ptr;
    for (size_t i = 0; i < n; i++) p[i] = val;
}

static int32_t katoi(const char *s, bool *ok) {
    *ok = false;
    while (*s == ' ') s++;
    int sign = 1;
    if (*s == '-') { sign = -1; s++; }
    else if (*s == '+') { s++; }
    int32_t val = 0;
    while (*s >= '0' && *s <= '9') {
        *ok = true;
        val = val * 10 + (*s - '0');
        s++;
    }
    return val * sign;
}

/* ───────────────────────── Serial COM1 (0x3F8) driver ───────────────────────── */
#define COM1 0x3F8

static void serial_init(void) {
    outb(COM1 + 1, 0x00); /* disable interrupts */
    outb(COM1 + 3, 0x80); /* enable DLAB */
    outb(COM1 + 0, 0x01); /* 115200 baud lo */
    outb(COM1 + 1, 0x00); /* hi */
    outb(COM1 + 3, 0x03); /* 8 bits, no parity, 1 stop */
    outb(COM1 + 2, 0xC7); /* enable FIFO */
    outb(COM1 + 4, 0x0B); /* IRQs enabled, RTS/DSR set */
}

static void serial_putc(char c) {
    for (uint32_t i = 0; i < 100000; i++) {
        if (inb(COM1 + 5) & 0x20) break;
    }
    if (c == '\n') outb(COM1, '\r');
    outb(COM1, (uint8_t)c);
}

static bool serial_has_char(void) {
    return (inb(COM1 + 5) & 0x01) != 0;
}

static char serial_getc(void) {
    return (char)inb(COM1);
}

/* ───────────────────────── VGA 80x25 text console ───────────────────────── */
#define VGA_WIDTH  80
#define VGA_HEIGHT 25
#define VGA_MEM    ((volatile uint16_t *)0xB8000)

enum vga_color {
    COL_BLACK = 0, COL_BLUE = 1, COL_GREEN = 2, COL_CYAN = 3,
    COL_RED = 4, COL_MAGENTA = 5, COL_BROWN = 6, COL_LGRAY = 7,
    COL_DGRAY = 8, COL_LBLUE = 9, COL_LGREEN = 10, COL_LCYAN = 11,
    COL_LRED = 12, COL_LMAGENTA = 13, COL_YELLOW = 14, COL_WHITE = 15,
};

static uint16_t vga_row = 0;
static uint16_t vga_col = 0;
static uint8_t  vga_attr = (COL_BLACK << 4) | COL_LGRAY;

static inline uint8_t make_attr(uint8_t fg, uint8_t bg) {
    return (uint8_t)((bg << 4) | (fg & 0x0F));
}

static inline uint16_t make_cell(char c, uint8_t attr) {
    return (uint16_t)((uint8_t)c | ((uint16_t)attr << 8));
}

static void vga_sync_cursor(void) {
    uint16_t pos = (uint16_t)(vga_row * VGA_WIDTH + vga_col);
    outb(0x3D4, 0x0F);
    outb(0x3D5, (uint8_t)(pos & 0xFF));
    outb(0x3D4, 0x0E);
    outb(0x3D5, (uint8_t)((pos >> 8) & 0xFF));
}

static void vga_scroll(void) {
    for (uint16_t r = 1; r < VGA_HEIGHT; r++) {
        for (uint16_t c = 0; c < VGA_WIDTH; c++) {
            VGA_MEM[(r - 1) * VGA_WIDTH + c] = VGA_MEM[r * VGA_WIDTH + c];
        }
    }
    for (uint16_t c = 0; c < VGA_WIDTH; c++) {
        VGA_MEM[(VGA_HEIGHT - 1) * VGA_WIDTH + c] = make_cell(' ', vga_attr);
    }
    vga_row = VGA_HEIGHT - 1;
}

static void kclear(void) {
    uint8_t blank = make_attr(COL_LGRAY, COL_BLACK);
    for (uint16_t i = 0; i < VGA_WIDTH * VGA_HEIGHT; i++) {
        VGA_MEM[i] = make_cell(' ', blank);
    }
    vga_row = 0;
    vga_col = 0;
    vga_sync_cursor();
}

static void ksetcolor(uint8_t fg, uint8_t bg) {
    vga_attr = make_attr(fg, bg);
}

static void kputc(char c) {
    serial_putc(c);
    if (c == '\r') {
        vga_col = 0;
        vga_sync_cursor();
        return;
    }
    if (c == '\n') {
        vga_col = 0;
        vga_row++;
        if (vga_row >= VGA_HEIGHT) vga_scroll();
        vga_sync_cursor();
        return;
    }
    if (c == '\b') {
        if (vga_col > 0) {
            vga_col--;
            VGA_MEM[vga_row * VGA_WIDTH + vga_col] = make_cell(' ', vga_attr);
            vga_sync_cursor();
        }
        return;
    }
    VGA_MEM[vga_row * VGA_WIDTH + vga_col] = make_cell(c, vga_attr);
    vga_col++;
    if (vga_col >= VGA_WIDTH) {
        vga_col = 0;
        vga_row++;
        if (vga_row >= VGA_HEIGHT) vga_scroll();
    }
    vga_sync_cursor();
}

static void kputs(const char *s) {
    while (*s) kputc(*s++);
}

static void kput_u32(uint32_t v) {
    char buf[12];
    int i = 0;
    if (v == 0) { kputc('0'); return; }
    while (v > 0 && i < 11) {
        buf[i++] = (char)('0' + (v % 10));
        v /= 10;
    }
    while (i > 0) kputc(buf[--i]);
}

static void kput_i32(int32_t v) {
    if (v < 0) {
        kputc('-');
        kput_u32((uint32_t)(-(v + 1)) + 1U);
    } else {
        kput_u32((uint32_t)v);
    }
}

static void kput_hex(uint32_t v) {
    const char *hex = "0123456789ABCDEF";
    kputs("0x");
    for (int shift = 28; shift >= 0; shift -= 4) {
        kputc(hex[(v >> shift) & 0xF]);
    }
}

static void kput_2d(uint8_t v) {
    kputc((char)('0' + (v / 10) % 10));
    kputc((char)('0' + (v % 10)));
}

/* ───────────────────────── CMOS RTC Clock ───────────────────────── */
static uint8_t cmos_read(uint8_t reg) {
    outb(0x70, reg);
    io_wait();
    return inb(0x71);
}

static uint8_t bcd_to_bin(uint8_t v) {
    return (uint8_t)((v & 0x0F) + ((v >> 4) * 10));
}

static void cmd_clock(void) {
    while (cmos_read(0x0A) & 0x80) {}
    uint8_t sec  = cmos_read(0x00);
    uint8_t min  = cmos_read(0x02);
    uint8_t hour = cmos_read(0x04);
    uint8_t day  = cmos_read(0x07);
    uint8_t mon  = cmos_read(0x08);
    uint8_t year = cmos_read(0x09);
    uint8_t regb = cmos_read(0x0B);

    if (!(regb & 0x04)) {
        sec  = bcd_to_bin(sec);
        min  = bcd_to_bin(min);
        hour = bcd_to_bin(hour & 0x7F);
        day  = bcd_to_bin(day);
        mon  = bcd_to_bin(mon);
        year = bcd_to_bin(year);
    }

    kputs("CMOS RTC (UTC): 20");
    kput_2d(year); kputc('-'); kput_2d(mon); kputc('-'); kput_2d(day);
    kputc(' ');
    kput_2d(hour); kputc(':'); kput_2d(min); kputc(':'); kput_2d(sec);
    kputc('\n');
}

/* ───────────────────────── In-memory VesperFS (RAMFS) ───────────────────────── */
#define MAX_FILES     16
#define MAX_FNAME     24
#define MAX_FCONTENT  256

typedef struct {
    bool used;
    char name[MAX_FNAME];
    char data[MAX_FCONTENT];
} vfile_t;

static vfile_t ramfs[MAX_FILES];

static void vfs_init(void) {
    kmemset(ramfs, 0, sizeof(ramfs));

    ramfs[0].used = true;
    kstrcpy(ramfs[0].name, "README.txt", MAX_FNAME);
    kstrcpy(ramfs[0].data,
        "Welcome to Vesper Bare-Metal Microkernel 0.1-alpha!\n"
        "Running independently on x86 hardware with ZERO Linux/Windows.\n"
        "For full desktop apps (Play Store/MS Store/Linux), boot Vesper 1.0 ISO.",
        MAX_FCONTENT);

    ramfs[1].used = true;
    kstrcpy(ramfs[1].name, "vesper.cfg", MAX_FNAME);
    kstrcpy(ramfs[1].data,
        "os=Vesper Microkernel\nversion=0.1.0-alpha\narch=x86-32\nconsole=vga+com1",
        MAX_FCONTENT);
}

static int vfs_find(const char *name) {
    for (int i = 0; i < MAX_FILES; i++) {
        if (ramfs[i].used && kstrcmp(ramfs[i].name, name) == 0) return i;
    }
    return -1;
}

/* ───────────────────────── Tiny kernel bump heap ───────────────────────── */
#define KHEAP_SIZE 8192
static uint8_t  kheap_buf[KHEAP_SIZE];
static uint32_t kheap_used = 0;

static void *kmalloc_bump(uint32_t bytes) {
    bytes = (bytes + 7U) & ~7U;
    if (kheap_used + bytes > KHEAP_SIZE) return NULL;
    void *p = &kheap_buf[kheap_used];
    kheap_used += bytes;
    return p;
}

/* ───────────────────────── CPUID probe ───────────────────────── */
static void cmd_cpu(void) {
    uint32_t eax, ebx, ecx, edx;
    char vendor[13];
    cpuid(0, &eax, &ebx, &ecx, &edx);
    *(uint32_t *)&vendor[0] = ebx;
    *(uint32_t *)&vendor[4] = edx;
    *(uint32_t *)&vendor[8] = ecx;
    vendor[12] = '\0';

    kputs("CPU Vendor:   ");
    kputs(vendor);
    kputc('\n');

    uint32_t max_ext = 0;
    cpuid(0x80000000U, &max_ext, &ebx, &ecx, &edx);
    if (max_ext >= 0x80000004U) {
        char brand[49];
        uint32_t *b = (uint32_t *)brand;
        for (uint32_t i = 0; i < 3; i++) {
            cpuid(0x80000002U + i, &b[i * 4 + 0], &b[i * 4 + 1], &b[i * 4 + 2], &b[i * 4 + 3]);
        }
        brand[48] = '\0';
        const char *p = brand;
        while (*p == ' ') p++;
        kputs("CPU Model:    ");
        kputs(p);
        kputc('\n');
    }

    cpuid(1, &eax, &ebx, &ecx, &edx);
    kputs("Features:    ");
    if (edx & (1U << 0))  kputs(" FPU");
    if (edx & (1U << 6))  kputs(" PAE");
    if (edx & (1U << 9))  kputs(" APIC");
    if (edx & (1U << 23)) kputs(" MMX");
    if (edx & (1U << 25)) kputs(" SSE");
    if (edx & (1U << 26)) kputs(" SSE2");
    if (ecx & (1U << 0))  kputs(" SSE3");
    if (ecx & (1U << 28)) kputs(" AVX");
    if (max_ext >= 0x80000001U) {
        cpuid(0x80000001U, &eax, &ebx, &ecx, &edx);
        if (edx & (1U << 29)) kputs(" x86-64(LM)");
    }
    kputc('\n');
}

/* ───────────────────────── PC Speaker beep via PIT channel 2 ───────────────────────── */
static void cmd_beep(void) {
    uint32_t div = 1193180U / 660U;
    outb(0x43, 0xB6);
    outb(0x42, (uint8_t)(div & 0xFF));
    outb(0x42, (uint8_t)((div >> 8) & 0xFF));
    uint8_t tmp = inb(0x61);
    outb(0x61, tmp | 3);
    for (volatile uint32_t d = 0; d < 2500000U; d++) {}
    outb(0x61, tmp & (uint8_t)~3);
    kputs("[pit] Played 660 Hz tone.\n");
}

/* ───────────────────────── PS/2 Scancode Set 1 + Serial input ───────────────────────── */
static const char sc_normal[128] = {
    0,  27, '1','2','3','4','5','6','7','8','9','0','-','=','\b',
    '\t','q','w','e','r','t','y','u','i','o','p','[',']','\n',
    0,  'a','s','d','f','g','h','j','k','l',';','\'','`',
    0,  '\\','z','x','c','v','b','n','m',',','.','/', 0,
    '*', 0,  ' ', 0
};

static const char sc_shift[128] = {
    0,  27, '!','@','#','$','%','^','&','*','(',')','_','+','\b',
    '\t','Q','W','E','R','T','Y','U','I','O','P','{','}','\n',
    0,  'A','S','D','F','G','H','J','K','L',':','"','~',
    0,  '|','Z','X','C','V','B','N','M','<','>','?', 0,
    '*', 0,  ' ', 0
};

static bool shift_held = false;
static bool caps_lock  = false;

static char read_key_blocking(void) {
    for (;;) {
        /* Support serial COM1 input for headless QEMU testing */
        if (serial_has_char()) {
            char c = serial_getc();
            if (c == '\r') return '\n';
            if (c == 0x7F) return '\b';
            return c;
        }
        /* Poll PS/2 controller output buffer (bit 0 = data ready, bit 5 = mouse) */
        uint8_t st = inb(0x64);
        if ((st & 0x01) && !(st & 0x20)) {
            uint8_t sc = inb(0x60);
            if (sc == 0x2A || sc == 0x36) { shift_held = true; continue; }
            if (sc == 0xAA || sc == 0xB6) { shift_held = false; continue; }
            if (sc == 0x3A) { caps_lock = !caps_lock; continue; }
            if (sc & 0x80) continue; /* key release */
            if (sc < 128) {
                char c = shift_held ? sc_shift[sc] : sc_normal[sc];
                if (caps_lock && c >= 'a' && c <= 'z') c = (char)(c - 32);
                else if (caps_lock && c >= 'A' && c <= 'Z') c = (char)(c + 32);
                if (c != 0) return c;
            }
        }
    }
}

static void readline(char *buf, size_t max_len) {
    size_t len = 0;
    for (;;) {
        char c = read_key_blocking();
        if (c == '\n') {
            kputc('\n');
            buf[len] = '\0';
            return;
        } else if (c == '\b') {
            if (len > 0) {
                len--;
                kputc('\b');
            }
        } else if (c >= 32 && c < 127 && len + 1 < max_len) {
            buf[len++] = c;
            kputc(c);
        }
    }
}

/* ───────────────────────── Power / Reboot ───────────────────────── */
static void do_reboot(void) {
    kputs("Rebooting system via 8042 keyboard controller...\n");
    uint8_t good = 0x02;
    while (good & 0x02) good = inb(0x64);
    outb(0x64, 0xFE);
    for (;;) { __asm__ volatile ("cli; hlt"); }
}

static void do_halt(void) {
    kputs("Powering off Vesper Microkernel. Safe to turn off computer.\n");
    /* QEMU / Bochs / VirtualBox ACPI shutdown ports */
    outw(0x604, 0x2000);
    outw(0xB004, 0x2000);
    outw(0x4004, 0x3400);
    for (;;) { __asm__ volatile ("cli; hlt"); }
}

/* ───────────────────────── Boot state & Shell ───────────────────────── */
static uint32_t g_boot_magic = 0;
static uint32_t g_mem_lower_kb = 0;
static uint32_t g_mem_upper_kb = 0;

static void parse_boot_info(uint32_t magic, uint32_t mbi) {
    g_boot_magic = magic;
    if (magic == MB1_BOOT_MAGIC && mbi != 0) {
        const uint32_t *info = (const uint32_t *)(uintptr_t)mbi;
        if (info[0] & 0x01U) {
            g_mem_lower_kb = info[1];
            g_mem_upper_kb = info[2];
        }
    } else {
        /* Read base/extended memory directly from CMOS (fallback for raw MBR boot) */
        g_mem_lower_kb = (uint32_t)cmos_read(0x15) | ((uint32_t)cmos_read(0x16) << 8);
        g_mem_upper_kb = (uint32_t)cmos_read(0x17) | ((uint32_t)cmos_read(0x18) << 8);
    }
}

static void print_banner(void) {
    kclear();
    ksetcolor(COL_LCYAN, COL_BLACK);
    kputs("===============================================================================\n");
    ksetcolor(COL_WHITE, COL_BLACK);
    kputs("  *  VESPER BARE-METAL MICROKERNEL ");
    kputs(VESPER_VERSION);
    kputs("  (\"Twilight\")\n");
    ksetcolor(COL_LGRAY, COL_BLACK);
    kputs("     Independent x86 32-bit OS — ZERO Linux, ZERO Debian, ZERO Windows\n");
    ksetcolor(COL_LCYAN, COL_BLACK);
    kputs("===============================================================================\n");

    ksetcolor(COL_LGREEN, COL_BLACK);
    kputs("[OK] ");
    ksetcolor(COL_LGRAY, COL_BLACK);
    kputs("Bootloader: ");
    if (g_boot_magic == VESPER_MBR_MAGIC) kputs("Vesper Stage-1 BIOS MBR (raw disk)\n");
    else if (g_boot_magic == MB1_BOOT_MAGIC) kputs("Multiboot1 (GRUB / QEMU)\n");
    else if (g_boot_magic == MB2_BOOT_MAGIC) kputs("Multiboot2 (GRUB2)\n");
    else { kputs("Unknown (magic="); kput_hex(g_boot_magic); kputs(")\n"); }

    ksetcolor(COL_LGREEN, COL_BLACK);
    kputs("[OK] ");
    ksetcolor(COL_LGRAY, COL_BLACK);
    kputs("Drivers ready: VGA 80x25, COM1 115200 UART, PS/2 Keyboard, CMOS RTC, RAMFS\n");

    ksetcolor(COL_YELLOW, COL_BLACK);
    kputs("[INFO] ");
    ksetcolor(COL_LGRAY, COL_BLACK);
    kputs("Type 'help' for commands. (Experimental bare-metal CLI kernel.)\n\n");
}

static void exec_cmd(const char *line) {
    while (*line == ' ') line++;
    if (*line == '\0') return;

    if (kstrcmp(line, "help") == 0) {
        ksetcolor(COL_WHITE, COL_BLACK);
        kputs("Vesper Microkernel Built-in Commands:\n");
        ksetcolor(COL_LGRAY, COL_BLACK);
        kputs("  help                 Show this command list\n");
        kputs("  uname                Print kernel name, version & architecture\n");
        kputs("  about                Explain Vesper Microkernel vs Full Desktop OS\n");
        kputs("  cpu                  Probe processor vendor, model & CPUID flags\n");
        kputs("  mem                  Show detected BIOS/Multiboot RAM & kernel heap\n");
        kputs("  clock                Read live date/time from CMOS RTC hardware\n");
        kputs("  ls                   List files in VesperFS (in-memory RAMFS)\n");
        kputs("  cat <file>           Display file contents\n");
        kputs("  touch <file>         Create an empty file in RAMFS\n");
        kputs("  write <file> <text>  Write text into a RAMFS file\n");
        kputs("  rm <file>            Delete a RAMFS file\n");
        kputs("  calc <a> <op> <b>    Integer math (+, -, *, /)\n");
        kputs("  echo <text>          Print text to VGA & serial console\n");
        kputs("  beep                 Play a 660 Hz PC Speaker tone (PIT ch2)\n");
        kputs("  clear                Clear console screen\n");
        kputs("  reboot               Restart computer via 8042 controller\n");
        kputs("  halt                 Power off computer (ACPI / HLT)\n");
    } else if (kstrcmp(line, "uname") == 0 || kstrcmp(line, "uname -a") == 0) {
        kputs("VesperKernel vesper-baremetal ");
        kputs(VESPER_VERSION);
        kputs(" #1 FREESTANDING i686 Standalone\n");
    } else if (kstrcmp(line, "about") == 0) {
        kputs("Vesper Microkernel is compiled from scratch in x86 Assembly + C.\n");
        kputs("It boots directly on blank x86 hardware with NO existing OS.\n");
        kputs("Note: Running Linux, Windows (.exe), and Android (.apk) apps requires\n");
        kputs("the full Vesper OS 1.0 Twilight ISO (os-builder/ in ShivyNimy/Vesper).\n");
    } else if (kstrcmp(line, "cpu") == 0) {
        cmd_cpu();
    } else if (kstrcmp(line, "mem") == 0) {
        kputs("Conventional RAM: "); kput_u32(g_mem_lower_kb); kputs(" KiB\n");
        kputs("Extended RAM:     "); kput_u32(g_mem_upper_kb); kputs(" KiB (");
        kput_u32((g_mem_upper_kb + 1024U) / 1024U); kputs(" MiB reported)\n");
        kputs("Kernel bump heap: "); kput_u32(kheap_used); kputs(" / ");
        kput_u32(KHEAP_SIZE); kputs(" bytes used\n");
        /* Quick allocation check */
        void *probe = kmalloc_bump(16);
        if (probe) {
            kputs("Heap alloc test:  OK @ ");
            kput_hex((uint32_t)(uintptr_t)probe);
            kputc('\n');
        }
    } else if (kstrcmp(line, "clock") == 0 || kstrcmp(line, "date") == 0) {
        cmd_clock();
    } else if (kstrcmp(line, "ls") == 0) {
        for (int i = 0; i < MAX_FILES; i++) {
            if (ramfs[i].used) {
                kputs("  ");
                ksetcolor(COL_LCYAN, COL_BLACK);
                kputs(ramfs[i].name);
                ksetcolor(COL_LGRAY, COL_BLACK);
                kputs("  (");
                kput_u32((uint32_t)kstrlen(ramfs[i].data));
                kputs(" B)\n");
            }
        }
    } else if (kstrncmp(line, "cat ", 4) == 0) {
        int idx = vfs_find(line + 4);
        if (idx < 0) {
            ksetcolor(COL_LRED, COL_BLACK);
            kputs("cat: file not found\n");
            ksetcolor(COL_LGRAY, COL_BLACK);
        } else {
            kputs(ramfs[idx].data);
            kputc('\n');
        }
    } else if (kstrncmp(line, "touch ", 6) == 0) {
        const char *name = line + 6;
        if (*name == '\0') { kputs("usage: touch <file>\n"); return; }
        if (vfs_find(name) >= 0) return;
        for (int i = 0; i < MAX_FILES; i++) {
            if (!ramfs[i].used) {
                ramfs[i].used = true;
                kstrcpy(ramfs[i].name, name, MAX_FNAME);
                ramfs[i].data[0] = '\0';
                kputs("Created "); kputs(ramfs[i].name); kputc('\n');
                return;
            }
        }
        kputs("VesperFS full (max 16 files).\n");
    } else if (kstrncmp(line, "write ", 6) == 0) {
        const char *p = line + 6;
        char fname[MAX_FNAME];
        size_t fi = 0;
        while (*p && *p != ' ' && fi + 1 < MAX_FNAME) fname[fi++] = *p++;
        fname[fi] = '\0';
        while (*p == ' ') p++;
        if (fi == 0) { kputs("usage: write <file> <text>\n"); return; }
        int idx = vfs_find(fname);
        if (idx < 0) {
            for (int i = 0; i < MAX_FILES; i++) {
                if (!ramfs[i].used) { idx = i; ramfs[i].used = true; kstrcpy(ramfs[i].name, fname, MAX_FNAME); break; }
            }
        }
        if (idx < 0) { kputs("VesperFS full.\n"); return; }
        kstrcpy(ramfs[idx].data, p, MAX_FCONTENT);
        kputs("Wrote "); kput_u32((uint32_t)kstrlen(ramfs[idx].data));
        kputs(" bytes to "); kputs(ramfs[idx].name); kputc('\n');
    } else if (kstrncmp(line, "rm ", 3) == 0) {
        int idx = vfs_find(line + 3);
        if (idx < 0) kputs("rm: file not found\n");
        else { ramfs[idx].used = false; kputs("Removed.\n"); }
    } else if (kstrncmp(line, "echo ", 5) == 0) {
        kputs(line + 5);
        kputc('\n');
    } else if (kstrncmp(line, "calc ", 5) == 0) {
        const char *p = line + 5;
        bool ok1 = false, ok2 = false;
        int32_t a = katoi(p, &ok1);
        while (*p && *p != ' ') p++;
        while (*p == ' ') p++;
        char op = *p;
        if (*p) p++;
        while (*p == ' ') p++;
        int32_t b = katoi(p, &ok2);
        if (!ok1 || !ok2) { kputs("usage: calc <a> <+|-|*|/> <b>\n"); return; }
        int32_t res = 0;
        if (op == '+') res = a + b;
        else if (op == '-') res = a - b;
        else if (op == '*') res = a * b;
        else if (op == '/') {
            if (b == 0) { kputs("error: divide by zero\n"); return; }
            res = a / b;
        } else { kputs("unknown operator (use + - * /)\n"); return; }
        kput_i32(res);
        kputc('\n');
    } else if (kstrcmp(line, "beep") == 0) {
        cmd_beep();
    } else if (kstrcmp(line, "clear") == 0) {
        kclear();
    } else if (kstrcmp(line, "reboot") == 0) {
        do_reboot();
    } else if (kstrcmp(line, "halt") == 0 || kstrcmp(line, "poweroff") == 0 || kstrcmp(line, "shutdown") == 0) {
        do_halt();
    } else {
        ksetcolor(COL_LRED, COL_BLACK);
        kputs("Unknown command: ");
        kputs(line);
        ksetcolor(COL_LGRAY, COL_BLACK);
        kputs(" (try 'help')\n");
    }
}

void kernel_main(uint32_t magic, uint32_t mbi) {
    serial_init();
    parse_boot_info(magic, mbi);
    vfs_init();
    print_banner();

    char line[128];
    for (;;) {
        ksetcolor(COL_LMAGENTA, COL_BLACK);
        kputs("vesper");
        ksetcolor(COL_LCYAN, COL_BLACK);
        kputs("# ");
        ksetcolor(COL_WHITE, COL_BLACK);
        readline(line, sizeof(line));
        ksetcolor(COL_LGRAY, COL_BLACK);
        exec_cmd(line);
    }
}

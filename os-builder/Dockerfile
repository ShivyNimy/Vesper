# Containerized Debian live-build environment for Vesper OS 1.0 "Twilight"
# Build:
#   docker build -t vesper-iso-builder ./os-builder
# Run (produces ./os-builder/out/vesper-os-1.0-twilight-amd64.iso):
#   docker run --rm --privileged -v "$PWD:/workspace" -w /workspace/os-builder vesper-iso-builder amd64

FROM debian:bookworm

ENV DEBIAN_FRONTEND=noninteractive

RUN if [ -f /etc/apt/sources.list.d/debian.sources ]; then \
      sed -i 's/^Components:.*/Components: main contrib non-free non-free-firmware/' /etc/apt/sources.list.d/debian.sources; \
    fi && \
    ARCH="$(dpkg --print-architecture)" && \
    BOOT_PKGS="grub-common" && \
    if [ "$ARCH" = "amd64" ]; then \
      BOOT_PKGS="$BOOT_PKGS isolinux syslinux-common syslinux-efi grub-pc-bin grub-efi-amd64-bin"; \
    elif [ "$ARCH" = "arm64" ]; then \
      BOOT_PKGS="$BOOT_PKGS grub-efi-arm64-bin"; \
    fi && \
    apt-get update && apt-get install -y \
      live-build \
      cpio \
      rsync \
      file \
      debootstrap \
      squashfs-tools \
      xorriso \
      $BOOT_PKGS \
      mtools \
      dosfstools \
      ca-certificates \
      curl \
      gnupg \
      git \
      python3 \
    && rm -rf /var/lib/apt/lists/*

ENTRYPOINT ["bash", "./build-iso.sh"]
CMD ["amd64"]

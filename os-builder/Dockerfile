# Containerized Debian live-build environment for Vesper OS 1.0 "Twilight"
# Build:
#   docker build -t vesper-iso-builder ./os-builder
# Run (produces ./os-builder/out/vesper-os-1.0-twilight-amd64.iso):
#   docker run --rm --privileged -v "$PWD:/workspace" -w /workspace/os-builder vesper-iso-builder amd64

FROM debian:bookworm

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    live-build \
    debootstrap \
    squashfs-tools \
    xorriso \
    isolinux \
    syslinux-common \
    syslinux-efi \
    grub-pc-bin \
    grub-efi-amd64-bin \
    grub-efi-arm64-bin \
    grub-common \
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

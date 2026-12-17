# Flashing guide — Imou HX21 (you flash it yourself)

> **Brick warning.** Flashing replaces the bootloader stages (BL2/FIP) and
> the UBI partition. A wrong file, wrong partition, or power cut can
> permanently brick the router. The **Factory** partition holds Wi-Fi
> calibration and MAC addresses — never erase or write it. Use wired
> Ethernet and stable power the whole time. If any step does not match
> your device, stop.

## 0. Identify first

Follow [DEVICE.md](DEVICE.md). Label must say HX21 (or LC-HX3001), 4 gigabit
ports, 12V/1A. Use only the **`imou_hx21`** profile.

## 1. Back up before anything

1. Stock UI: export/backup the configuration file, save it on your PC.
2. Photograph the bottom label (model, MAC, serial).
3. Once you have shell access (step 3), back up every MTD partition,
   especially **Factory**, and copy the backups off the router:

   ```sh
   cat /proc/mtd
   mkdir -p /tmp/backup
   # repeat per partition, matching names from /proc/mtd, e.g.:
   dd if=/dev/mtd0 of=/tmp/backup/mtd0.bin
   ```

   Copy `/tmp/backup` to your PC and keep it. This is your stock-restore
   path if anything goes wrong.

## 2. Download the correct files + verify checksums

From the official OpenWrt firmware selector, device `imou_hx21`, target
`mediatek/filogic`, latest stable 25.12.x:
https://firmware-selector.openwrt.org/?target=mediatek%2Ffilogic&id=imou_hx21

You need the files whose names contain **`imou_hx21`**:

- `...-imou_hx21-preloader.bin`
- `...-imou_hx21-bl31-uboot.fip`
- `...-imou_hx21-initramfs-recovery.itb`
- `...-imou_hx21-squashfs-sysupgrade.itb`

Verify every file against the published SHA-256 before use:

```sh
sha256sum openwrt-*-imou_hx21-*
# compare with the sha256sums file from the same download directory
```

**Never flash:** LC-HX3001/ImmortalWrt images on an HX21 label unit, any
other device's image, a file whose checksum does not match, or anything
into the Factory partition.

## 3. Get shell access on stock firmware

Two known routes (details in the upstream PR and forum thread linked in
DEVICE.md):

1. **UART:** open the case, connect a 3.3V UART adapter, set root password
   with `passwd`, start dropbear on port 22.
2. **Config restore (community method):** restore a modified config that
   enables SSH, as documented by the community. Treat community files
   with extra caution and verify what you restore.

## 4. Flash (exact order)

1. Copy the verified FIP to the router and write it:

   ```sh
   mtd write openwrt-*-imou_hx21-bl31-uboot.fip FIP
   ```

2. Set your PC to static IP `192.168.1.254/24`, gateway `192.168.1.1`,
   wired to a LAN port. Serve the initramfs recovery image by TFTP with
   the exact filename the bootloader expects (see upstream commit/forum
   for the current expected name).
3. Reboot the router; it loads the initramfs recovery image over TFTP.
4. In the recovery OpenWrt, run sysupgrade with the squashfs image:

   ```sh
   sysupgrade -n openwrt-*-imou_hx21-squashfs-sysupgrade.itb
   ```

5. To update the BL2 preloader as upstream describes, install `kmod-mtd-rw`
   first, then write the preloader to `bl2` exactly as the upstream commit
   says. This is the highest-risk write — only with verified checksum,
   wired connection, stable power, and your partition backups saved.

## 5. First boot setup

1. Browse to `http://192.168.1.1`, set a strong root password immediately.
2. Set Wi-Fi SSID/password (WPA2/WPA3), country code, timezone.
3. Update packages, then install HXWRT packages (see INSTALL.md).
4. Keep your stock backups and label photo somewhere safe.

## 6. Brick recovery

- **TFTP recovery:** the new U-Boot can load the initramfs recovery image
  over TFTP (reset-button / power-on sequence per upstream docs). Serve
  the verified `imou_hx21` initramfs file, boot it, then sysupgrade again.
- **UART:** if the web UI is dead but U-Boot lives, UART gives a console
  to re-run TFTP recovery manually.
- **Stock restore:** with your MTD backups (especially Factory untouched),
  partitions can be written back from a recovery environment. If BL2/FIP
  are corrupted and U-Boot does not start, recovery needs NAND-level
  tools — that is why checksums, backups and stable power matter.
- Never stop or remove unrelated services on the router (for example a
  `tseeder` process) as part of flashing; it is not part of this guide.

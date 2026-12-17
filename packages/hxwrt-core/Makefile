# SPDX-License-Identifier: Apache-2.0
# HXWRT core: UCI defaults, rpcd backend, CLI and init script.
# Target: Imou HX21 (MT7981B, mediatek/filogic), OpenWrt 25.12 / 24.10.

include $(TOPDIR)/rules.mk

PKG_NAME:=hxwrt-core
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0
PKG_MAINTAINER:=HXWRT contributors
PKGARCH:=all

include $(INCLUDE_DIR)/package.mk

define Package/hxwrt-core
  SECTION:=utils
  CATEGORY:=Utilities
  TITLE:=HXWRT core backend for Imou HX21
  URL:=https://github.com/rafixbo/hxwrt
  DEPENDS:=+rpcd +uci +jsonfilter
  PKGARCH:=all
endef

define Package/hxwrt-core/description
  HXWRT core service for the Imou HX21 (MT7981B, mediatek/filogic).
  Provides the hxwrt rpcd object (status, clients, traffic, health,
  LED control, reboot schedule, Wake-on-LAN, backup info), the
  hxwrt-cli command line tool, UCI defaults and a procd init script.
  Architecture independent; installs with apk on OpenWrt 25.12 and
  with opkg on OpenWrt 24.10. It never flashes firmware.
endef

define Package/hxwrt-core/conffiles
/etc/config/hxwrt
endef

define Build/Compile
endef

define Package/hxwrt-core/install
	$(INSTALL_DIR) $(1)/etc/config
	$(INSTALL_CONF) ./files/etc/config/hxwrt $(1)/etc/config/hxwrt
	$(INSTALL_DIR) $(1)/etc/init.d
	$(INSTALL_BIN) ./files/etc/init.d/hxwrt $(1)/etc/init.d/hxwrt
	$(INSTALL_DIR) $(1)/etc/uci-defaults
	$(INSTALL_BIN) ./files/etc/uci-defaults/99-hxwrt $(1)/etc/uci-defaults/99-hxwrt
	$(INSTALL_DIR) $(1)/usr/libexec/rpcd
	$(INSTALL_BIN) ./files/usr/libexec/rpcd/hxwrt $(1)/usr/libexec/rpcd/hxwrt
	$(INSTALL_DIR) $(1)/usr/sbin
	$(INSTALL_BIN) ./files/usr/sbin/hxwrt-cli $(1)/usr/sbin/hxwrt-cli
endef

define Package/hxwrt-core/postinst
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] && exit 0
/etc/init.d/hxwrt enable 2>/dev/null || true
/etc/init.d/rpcd reload 2>/dev/null || true
exit 0
endef

define Package/hxwrt-core/prerm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] && exit 0
/etc/init.d/hxwrt disable 2>/dev/null || true
exit 0
endef

$(eval $(call BuildPackage,hxwrt-core))

# SPDX-License-Identifier: Apache-2.0
# HXWRT flagship LuCI theme for Imou HX21 (MT7981B, mediatek/filogic).
# Works on OpenWrt 25.12 (apk) and 24.10 (opkg); architecture independent.

include $(TOPDIR)/rules.mk

LUCI_TITLE:=HXWRT flagship theme
LUCI_DESCRIPTION:=Modern responsive LuCI theme with dark/light support, \
	designed for the Imou HX21 and other mediatek/filogic routers.
LUCI_DEPENDS:=+luci-base
LUCI_PKGARCH:=all

PKG_NAME:=luci-theme-hxwrt
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0
PKG_MAINTAINER:=HXWRT contributors

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature

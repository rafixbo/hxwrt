# SPDX-License-Identifier: Apache-2.0
# HXWRT LuCI application: dashboard, clients, VPN, parental, QoS, system.
# Works on OpenWrt 25.12 (apk) and 24.10 (opkg); architecture independent.

include $(TOPDIR)/rules.mk

LUCI_TITLE:=HXWRT router management application
LUCI_DESCRIPTION:=Dashboard, connected clients, VPN, parental controls, \
	QoS and system tools for the Imou HX21 (MT7981B, mediatek/filogic), \
	backed by the hxwrt-core rpcd service.
LUCI_DEPENDS:=+hxwrt-core +luci-base +rpcd
LUCI_PKGARCH:=all

PKG_NAME:=luci-app-hxwrt
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0
PKG_MAINTAINER:=HXWRT contributors

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature

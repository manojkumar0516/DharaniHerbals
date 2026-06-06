import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, StatusBar, SafeAreaView } from 'react-native';
import { 
  User, MapPin, ShoppingBag, HelpCircle, FileText, 
  ShieldCheck, Truck, Phone, Mail, LogOut, ChevronRight, ArrowRight
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../theme/colors';
import { useAuthStore } from '../store/useAuthStore';
import LogoutModal from '../components/LogoutModal';

const { width } = Dimensions.get('window');

export default function ProfileScreen() {
  const navigation = useNavigation<any>();
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const performLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  const renderMenuItem = (icon: any, title: string, subtitle?: string, bgColor: string = '#F1F5F9') => (
    <TouchableOpacity style={styles.menuItem} activeOpacity={0.7}>
      <View style={[styles.menuIconContainer, { backgroundColor: bgColor }]}>
        {icon}
      </View>
      <View style={styles.menuTextContainer}>
        <Text style={styles.menuTitle}>{title}</Text>
        {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
      </View>
      <ChevronRight color="#CBD5E1" size={20} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" translucent={false} />
      
      {/* Clean Modern Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Profile</Text>
      </View>

      {!isAuthenticated ? (
        <View style={styles.guestContainer}>
          <View style={styles.guestIconCircle}>
            <User size={56} color={colors.primary} />
          </View>
          <Text style={styles.guestTitle}>Welcome to Dharani</Text>
          <Text style={styles.guestSubtitle}>Sign in to view your verified profile, track orders, and manage shipping addresses.</Text>
          <TouchableOpacity 
            style={styles.loginBtn}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginBtnText}>Login / Sign Up</Text>
            <ArrowRight color={colors.white} size={20} style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* User Card */}
        <View style={styles.userCard}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>
              {user?.name ? user.name.charAt(0).toUpperCase() : 'G'}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name || 'Guest User'}</Text>
            
            {user?.phone && (
              <View style={styles.contactRow}>
                <Phone color={colors.textSecondary} size={14} />
                <Text style={styles.userContact}>{user.phone}</Text>
              </View>
            )}

            <View style={styles.badgePill}>
              <ShieldCheck color="#16A34A" size={14} />
              <Text style={styles.badgeText}>Verified Member</Text>
            </View>
          </View>
        </View>

        {/* Account Settings */}
        <Text style={styles.sectionTitle}>Account Settings</Text>
        <View style={styles.actionsList}>
          {renderMenuItem(<User color={colors.primary} size={22} />, 'Personal Information', 'Update your details', 'rgba(16, 185, 129, 0.1)')}
          {renderMenuItem(<MapPin color={colors.primary} size={22} />, 'Shipping Addresses', 'Manage delivery locations', 'rgba(16, 185, 129, 0.1)')}
        </View>

        {/* Orders */}
        <Text style={styles.sectionTitle}>Orders</Text>
        <View style={styles.actionsList}>
          {renderMenuItem(<ShoppingBag color="#2563EB" size={22} />, 'My Orders', 'View all your past orders', 'rgba(37, 99, 235, 0.1)')}
          {renderMenuItem(<Truck color="#2563EB" size={22} />, 'Order Tracking', 'Track active deliveries', 'rgba(37, 99, 235, 0.1)')}
        </View>

        {/* Support & Policies */}
        <Text style={styles.sectionTitle}>Support & Policies</Text>
        <View style={styles.actionsList}>
          {renderMenuItem(<HelpCircle color="#D97706" size={22} />, 'FAQs', undefined, 'rgba(217, 119, 6, 0.1)')}
          {renderMenuItem(<ShieldCheck color="#D97706" size={22} />, 'Privacy Policy', undefined, 'rgba(217, 119, 6, 0.1)')}
          {renderMenuItem(<FileText color="#D97706" size={22} />, 'Terms & Conditions', undefined, 'rgba(217, 119, 6, 0.1)')}
        </View>

        {/* Contact Us */}
        <Text style={styles.sectionTitle}>Contact Us</Text>
        <View style={styles.actionsList}>
          {renderMenuItem(<Phone color="#0F172A" size={22} />, '+91 97881 22001', 'Call for support', 'rgba(15, 23, 42, 0.1)')}
          {renderMenuItem(<Mail color="#0F172A" size={22} />, 'info@dharaniherbbals.in', 'Email us anytime', 'rgba(15, 23, 42, 0.1)')}
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={() => setShowLogoutModal(true)} activeOpacity={0.8}>
          <LogOut color="#EF4444" size={20} />
          <Text style={styles.logoutText}>Secure Logout</Text>
        </TouchableOpacity>

        {/* Footer info */}
        <View style={styles.footerInfo}>
          <Text style={styles.footerText}>© 2026 Dharani Herbbals. All rights reserved.</Text>
          <Text style={styles.footerText}>Managed by ARUMUGAM POONKODI</Text>
          <Text style={styles.footerText}>Developed by ThinkAside</Text>
        </View>
        
      </ScrollView>
      )}

      {/* Logout Modal */}
      <LogoutModal
        visible={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={performLogout}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#F8FAFC',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.5,
  },
  guestContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  guestIconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 5,
  },
  guestTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 10,
    letterSpacing: -0.5,
  },
  guestSubtitle: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 35,
    lineHeight: 22,
  },
  loginBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 35,
    borderRadius: 20,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
  },
  loginBtnText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '800',
  },
  scrollContent: {
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  userCard: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 24,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  avatarContainer: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 4,
    borderColor: '#F0FDF4',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarText: {
    fontSize: 34,
    fontWeight: '900',
    color: colors.white,
  },
  userInfo: {
    alignItems: 'center',
  },
  userName: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.text,
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  userContact: {
    fontSize: 14,
    color: colors.textSecondary,
    marginLeft: 6,
    fontWeight: '600',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 10,
  },
  badgeText: {
    color: '#16A34A',
    fontWeight: '800',
    fontSize: 12,
    marginLeft: 4,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: colors.text,
    marginBottom: 12,
    letterSpacing: -0.5,
    paddingHorizontal: 4,
  },
  actionsList: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  menuIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: '#FEF2F2',
    paddingVertical: 18,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FEE2E2',
    marginBottom: 20,
    marginTop: 10,
  },
  logoutText: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '800',
    marginLeft: 10,
  },
  footerInfo: {
    alignItems: 'center',
    padding: 20,
  },
  footerText: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 5,
    fontWeight: '600',
  }
});

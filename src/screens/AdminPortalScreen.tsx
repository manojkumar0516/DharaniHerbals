import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Dimensions, StatusBar, FlatList, Image, Alert, ActivityIndicator,
  SafeAreaView, Modal, TextInput, KeyboardAvoidingView, Platform
} from 'react-native';
import {
  LogOut, Users, Package, ShoppingBag, TrendingUp,
  ChevronRight, PlusCircle, Trash2, RefreshCw, Image as ImageIcon,
  Edit2, X, Save
} from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useAuthStore } from '../store/useAuthStore';
import { useProductStore } from '../store/useProductStore';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import LogoutModal from '../components/LogoutModal';
import { launchImageLibrary } from 'react-native-image-picker';

const { width } = Dimensions.get('window');

const BASE_URL = 'https://ungreased-repulsive-consuming.ngrok-free.dev';
const getImageUrl = (url: string | null) => {
  if (!url) return null;
  if (url.startsWith('http')) return { uri: url };
  return { uri: `${BASE_URL}${url}` };
};

export default function AdminPortalScreen() {
  const logout = useAuthStore((state) => state.logout);
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const { products, isLoading, fetchData, deleteProduct, updateProduct } = useProductStore();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Edit Modal States
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    price: '',
    description: '',
    stock: '',
    category: '',
    product_id: '',
  });
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedImage, setSelectedImage] = useState<any>(null);

  useEffect(() => {
    if (isFocused) {
      fetchData();
    }
  }, [isFocused]);

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const performLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      'Delete Product',
      `Are you sure you want to delete "${name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingId(id);
            try {
              await deleteProduct(id);
              Alert.alert('Success', 'Product deleted successfully');
              await fetchData();
            } catch {
              Alert.alert('Error', 'Failed to delete product. Please try again.');
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
  };

  const handleEdit = (product: any) => {
    setEditingProduct(product);
    setEditFormData({
      name: product.name || '',
      price: product.price?.toString() || '',
      description: product.description || '',
      stock: product.stock?.toString() || '',
      category: product.category_name || product.category || '',
      product_id: String(product.id),
    });
    setSelectedImage(null);
    setEditModalVisible(true);
  };

  const pickEditImage = async () => {
    try {
      const { launchImageLibrary } = require('react-native-image-picker');
      const response = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 1,
      });
      
      if (response.didCancel) {
        return;
      }
      
      if (response.errorCode) {
        // Suppress the infamous getScheme null object reference error on custom Android OS
        if (response.errorMessage && response.errorMessage.includes('getScheme')) {
          console.log('Suppressed Android native getScheme crash from image picker.');
          return;
        }
        Alert.alert('Error', response.errorMessage || 'Failed to select image');
        return;
      }
      
      if (response.assets && response.assets[0]) {
        const asset = response.assets[0];
        if (!asset.uri) return;
        const type = asset.type || 'image/jpeg';
        const extension = type.split('/')[1] || 'jpg';
        setSelectedImage({
          uri: asset.uri,
          type: type,
          name: asset.fileName || `product_${Date.now()}.${extension}`,
        });
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to open gallery');
    }
  };

  const handleUpdateProduct = async () => {
    if (!editFormData.name.trim()) {
      Alert.alert('Error', 'Please enter product name');
      return;
    }
    if (!editFormData.price || parseFloat(editFormData.price) <= 0) {
      Alert.alert('Error', 'Please enter valid price');
      return;
    }

    setIsUpdating(true);
    try {
      const formData = new FormData();
      formData.append('product_id', editFormData.product_id);
      formData.append('name', editFormData.name);
      formData.append('price', editFormData.price);
      formData.append('description', editFormData.description || '');
      formData.append('stock', editFormData.stock || '0');
      formData.append('category', editFormData.category || 'Uncategorized');

      if (selectedImage) {
        let fileUri = selectedImage.uri;
        if (Platform.OS === 'android' && !fileUri.startsWith('file://') && !fileUri.startsWith('content://')) {
          fileUri = `file://${fileUri}`;
        }
        
        const type = selectedImage.type || 'image/jpeg';
        const extension = type.split('/')[1] || 'jpg';
        const finalName = selectedImage.name 
          ? selectedImage.name.replace(/[^a-zA-Z0-9.\-_]/g, '_') 
          : `product_edit_${Date.now()}.${extension}`;

        formData.append('image', {
          uri: fileUri,
          type: type,
          name: finalName,
        } as any);
      }

      await updateProduct(editFormData.product_id, formData);
      Alert.alert('Success', 'Product updated successfully');
      setEditModalVisible(false);

      // Refresh the product list
      await fetchData();

    } catch (error: any) {
      console.error('Update error:', error);
      Alert.alert('Error', error?.message || 'Failed to update product');
    } finally {
      setIsUpdating(false);
    }
  };

  const renderProduct = ({ item }: { item: any }) => {
    const imgSrc = getImageUrl(item.image);
    const isDeleting = deletingId === String(item.id);
    return (
      <View style={styles.productCard}>
        <View style={styles.productImageBox}>
          {imgSrc ? (
            <Image source={imgSrc} style={styles.productImage} />
          ) : (
            <Package color="#CBD5E1" size={28} />
          )}
        </View>
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.productCategory}>{item.category_name || 'Uncategorized'}</Text>
          <View style={styles.productMeta}>
            <Text style={styles.productPrice}>₹{item.price}</Text>
            <View style={styles.stockBadge}>
              <Text style={styles.stockText}>Stock: {item.stock}</Text>
            </View>
          </View>
        </View>
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => handleEdit(item)}
          >
            <Edit2 color="#2563EB" size={20} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => handleDelete(String(item.id), item.name)}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color="#EF4444" />
            ) : (
              <Trash2 color="#EF4444" size={20} />
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" translucent={false} />

      {/* Clean Modern Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.adminTitle}>Admin Portal</Text>
        </View>
        <TouchableOpacity style={styles.logoutIconBtn} onPress={handleLogout}>
          <LogOut color="#EF4444" size={22} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <View style={[styles.iconBg, { backgroundColor: 'rgba(16,185,129,0.1)' }]}>
              <Package color={colors.primary} size={20} />
            </View>
            <Text style={styles.statValue}>{products.length}</Text>
            <Text style={styles.statLabel}>Products</Text>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.iconBg, { backgroundColor: 'rgba(37,99,235,0.1)' }]}>
              <ShoppingBag color="#2563EB" size={20} />
            </View>
            <Text style={styles.statValue}>24</Text>
            <Text style={styles.statLabel}>Orders</Text>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.iconBg, { backgroundColor: 'rgba(217,119,6,0.1)' }]}>
              <Users color="#D97706" size={20} />
            </View>
            <Text style={styles.statValue}>1.2k</Text>
            <Text style={styles.statLabel}>Users</Text>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.iconBg, { backgroundColor: 'rgba(22,163,74,0.1)' }]}>
              <TrendingUp color="#16A34A" size={20} />
            </View>
            <Text style={styles.statValue}>₹45k</Text>
            <Text style={styles.statLabel}>Sales</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsList}>
          <TouchableOpacity
            style={styles.actionItem}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('AdminAddProduct')}
          >
            <View style={[styles.actionIcon, { backgroundColor: 'rgba(16,185,129,0.1)' }]}>
              <Package color={colors.primary} size={22} />
            </View>
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionTitle}>Add New Product</Text>
              <Text style={styles.actionSubtitle}>Add items to inventory</Text>
            </View>
            <ChevronRight color="#CBD5E1" size={20} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionItem}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('AdminAddCategory')}
          >
            <View style={[styles.actionIcon, { backgroundColor: 'rgba(37,99,235,0.1)' }]}>
              <PlusCircle color="#2563EB" size={22} />
            </View>
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionTitle}>Add New Category</Text>
              <Text style={styles.actionSubtitle}>Create shop categories</Text>
            </View>
            <ChevronRight color="#CBD5E1" size={20} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionItem}
            activeOpacity={0.7}
            onPress={() => navigation.navigate('AdminSliderManager')}
          >
            <View style={[styles.actionIcon, { backgroundColor: 'rgba(139,92,246,0.1)' }]}>
              <ImageIcon color="#8B5CF6" size={22} />
            </View>
            <View style={styles.actionTextContainer}>
              <Text style={styles.actionTitle}>Manage Home Sliders</Text>
              <Text style={styles.actionSubtitle}>Add, edit, or remove home page banners</Text>
            </View>
            <ChevronRight color="#CBD5E1" size={20} />
          </TouchableOpacity>
        </View>

        {/* Products List */}
        <View style={styles.productListHeader}>
          <Text style={styles.sectionTitle}>All Products</Text>
          <TouchableOpacity onPress={() => fetchData()} style={styles.refreshBtn}>
            <RefreshCw color={colors.primary} size={18} />
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 30 }} />
        ) : products.length === 0 ? (
          <View style={styles.emptyProducts}>
            <Package color="#CBD5E1" size={48} />
            <Text style={styles.emptyText}>No products yet</Text>
            <Text style={styles.emptySubText}>Tap "Add New Product" to get started</Text>
          </View>
        ) : (
          <View style={styles.productsContainer}>
            <FlatList
              data={products}
              renderItem={renderProduct}
              keyExtractor={(item) => String(item.id)}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            />
          </View>
        )}

        <View style={{ height: 30 }} />

        {/* Danger Zone */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.8}>
          <LogOut color="#EF4444" size={20} />
          <Text style={styles.logoutText}>Secure Logout</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Edit Product Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={editModalVisible}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Product</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <X color={colors.text} size={24} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Image Picker */}
              <TouchableOpacity style={styles.editImagePicker} onPress={pickEditImage}>
                {selectedImage ? (
                  <Image source={{ uri: selectedImage.uri }} style={styles.editPreviewImage} />
                ) : editingProduct?.image ? (
                  <Image source={getImageUrl(editingProduct.image)} style={styles.editPreviewImage} />
                ) : (
                  <View style={styles.editImagePlaceholder}>
                    <ImageIcon size={40} color="#CBD5E1" />
                    <Text style={styles.editImagePlaceholderText}>Tap to change image</Text>
                  </View>
                )}
              </TouchableOpacity>

              {/* Product Name */}
              <View style={styles.editFormGroup}>
                <Text style={styles.editLabel}>Product Name *</Text>
                <TextInput
                  style={styles.editInput}
                  value={editFormData.name}
                  onChangeText={(text) => setEditFormData({ ...editFormData, name: text })}
                  placeholder="Enter product name"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              {/* Price */}
              <View style={styles.editFormGroup}>
                <Text style={styles.editLabel}>Price *</Text>
                <TextInput
                  style={styles.editInput}
                  value={editFormData.price}
                  onChangeText={(text) => setEditFormData({ ...editFormData, price: text })}
                  placeholder="Enter price"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                />
              </View>

              {/* Stock */}
              <View style={styles.editFormGroup}>
                <Text style={styles.editLabel}>Stock Quantity</Text>
                <TextInput
                  style={styles.editInput}
                  value={editFormData.stock}
                  onChangeText={(text) => setEditFormData({ ...editFormData, stock: text })}
                  placeholder="Enter stock quantity"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                />
              </View>

              {/* Category */}
              <View style={styles.editFormGroup}>
                <Text style={styles.editLabel}>Category</Text>
                <TextInput
                  style={styles.editInput}
                  value={editFormData.category}
                  onChangeText={(text) => setEditFormData({ ...editFormData, category: text })}
                  placeholder="Enter category"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              {/* Description */}
              <View style={styles.editFormGroup}>
                <Text style={styles.editLabel}>Description</Text>
                <TextInput
                  style={[styles.editInput, styles.editTextArea]}
                  value={editFormData.description}
                  onChangeText={(text) => setEditFormData({ ...editFormData, description: text })}
                  placeholder="Enter product description"
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              {/* Update Button */}
              <TouchableOpacity
                style={[styles.updateButton, isUpdating && styles.updateButtonDisabled]}
                onPress={handleUpdateProduct}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <ActivityIndicator color={colors.white} size="small" />
                ) : (
                  <>
                    <Save color={colors.white} size={20} />
                    <Text style={styles.updateButtonText}>Save Changes</Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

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
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#F8FAFC',
  },
  greeting: { fontSize: 14, color: colors.textSecondary, marginBottom: 2, fontWeight: '600' },
  adminTitle: { fontSize: 26, fontWeight: '900', color: colors.text, letterSpacing: -1 },
  logoutIconBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(239,68,68,0.1)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(239,68,68,0.2)',
  },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 10 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 24 },
  statCard: {
    width: '48%',
    backgroundColor: colors.white,
    padding: 16, borderRadius: 24, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05, shadowRadius: 12, elevation: 2,
    alignItems: 'flex-start',
    borderWidth: 1, borderColor: '#F1F5F9',
  },
  iconBg: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  statValue: { fontSize: 24, fontWeight: '900', color: colors.text, letterSpacing: -0.5 },
  statLabel: { fontSize: 13, color: colors.textSecondary, fontWeight: '600', marginTop: 4 },
  sectionTitle: { fontSize: 20, fontWeight: '900', color: colors.text, letterSpacing: -0.5, marginBottom: 14 },
  actionsList: {
    backgroundColor: colors.white, borderRadius: 24, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05, shadowRadius: 12, elevation: 2, marginBottom: 30,
    borderWidth: 1, borderColor: '#F1F5F9',
  },
  actionItem: {
    flexDirection: 'row', alignItems: 'center',
    padding: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
  },
  actionIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  actionTextContainer: { flex: 1 },
  actionTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 4 },
  actionSubtitle: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  productListHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  refreshBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: 'rgba(16,185,129,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  productsContainer: {
    backgroundColor: 'transparent',
  },
  productCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 24, padding: 12,
    borderWidth: 1, borderColor: '#F1F5F9',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05, shadowRadius: 12, elevation: 2,
  },
  productImageBox: {
    width: 70, height: 70, borderRadius: 18,
    backgroundColor: '#F8FAFC',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', marginRight: 16,
  },
  productImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  productInfo: { flex: 1 },
  productName: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 4 },
  productCategory: { fontSize: 13, color: colors.textSecondary, fontWeight: '600', marginBottom: 8 },
  productMeta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  productPrice: { fontSize: 16, fontWeight: '900', color: colors.primary },
  stockBadge: {
    backgroundColor: '#F8FAFC', paddingHorizontal: 10,
    paddingVertical: 4, borderRadius: 10,
  },
  stockText: { fontSize: 12, color: colors.textSecondary, fontWeight: '700' },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  editBtn: {
    width: 44, height: 44, borderRadius: 16,
    backgroundColor: 'rgba(37,99,235,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  deleteBtn: {
    width: 44, height: 44, borderRadius: 16,
    backgroundColor: '#FEF2F2',
    alignItems: 'center', justifyContent: 'center',
  },
  emptyProducts: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 16 },
  emptySubText: { fontSize: 14, color: colors.textSecondary, marginTop: 6, fontWeight: '500' },
  logoutButton: {
    flexDirection: 'row', backgroundColor: '#FEF2F2',
    paddingVertical: 18, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#FEE2E2',
    marginTop: 10,
  },
  logoutText: { color: '#EF4444', fontSize: 16, fontWeight: '800', marginLeft: 10 },

  // Edit Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.text,
  },
  editImagePicker: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
  },
  editPreviewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  editImagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  editImagePlaceholderText: {
    marginTop: 12,
    color: colors.textSecondary,
    fontSize: 14,
  },
  editFormGroup: {
    marginBottom: 16,
  },
  editLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  editInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#F8FAFC',
  },
  editTextArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  updateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 20,
    marginBottom: 30,
  },
  updateButtonDisabled: {
    opacity: 0.7,
  },
  updateButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '800',
  },
});
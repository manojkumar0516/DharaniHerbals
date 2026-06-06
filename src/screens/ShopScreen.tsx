import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, SafeAreaView, TextInput, ScrollView, Dimensions, Animated, Modal } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Search, SlidersHorizontal, Star, Plus, X } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useProductStore } from '../store/useProductStore';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';
import CartSuccessModal from '../components/CartSuccessModal';

const { width } = Dimensions.get('window');

const getImageUrl = (url: string | any) => {
  if (!url) return { uri: 'https://via.placeholder.com/150' };
  if (typeof url !== 'string') return url;
  if (url.startsWith('http')) return { uri: url };
  return { uri: `https://ungreased-repulsive-consuming.ngrok-free.dev${url.startsWith('/') ? '' : '/'}${url}` };
};

const AnimatedCategoryChip = ({ title, isActive, onPress }: any) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.9,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 5,
      tension: 80,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[styles.categoryChip, isActive && styles.categoryChipActive]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
      >
        <Text style={[styles.categoryText, isActive && styles.categoryTextActive]}>
          {title}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const AnimatedProductCard = ({ item, index, navigation, onAddToCart }: { item: any, index: number, navigation: any, onAddToCart: (item: any) => void }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    fadeAnim.setValue(0);
    scaleAnim.setValue(0.9);
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: (index % 10) * 100, 
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        delay: (index % 10) * 100,
        useNativeDriver: true,
      })
    ]).start();
  }, [item.id, index]); 

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={styles.productCard}
        onPress={() => navigation.navigate('ProductDetails', { product: item })}
        activeOpacity={0.9}
      >
        <Image source={getImageUrl(item.image)} style={styles.productImageBackground} />
        
        <View style={styles.ratingBadge}>
          <Star color={colors.warning} size={12} fill={colors.warning} />
          <Text style={styles.ratingText}>4.8</Text>
        </View>

        <View style={styles.glassFooter}>
          <View style={styles.productInfo}>
            <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.productPrice}>₹{item.price}</Text>
          </View>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={() => onAddToCart(item)}
          >
            <Text style={styles.addButtonText}>Add</Text>
            <Plus color={colors.white} size={14} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default function ShopScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const [activeCategory, setActiveCategory] = useState(route.params?.category || 'All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (route.params?.category) {
      setActiveCategory(route.params.category);
    }
  }, [route.params?.category]);
  
  const { products, categories, fetchData } = useProductStore();
  const addToCart = useCartStore((state) => state.addToCart);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [showCartSuccess, setShowCartSuccess] = useState(false);

  const [sortOrder, setSortOrder] = useState<'default' | 'asc' | 'desc'>('default');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const [isFilterVisible, setIsFilterVisible] = useState(false);
  const [tempSortOrder, setTempSortOrder] = useState<'default' | 'asc' | 'desc'>('default');
  const [tempMinPrice, setTempMinPrice] = useState('');
  const [tempMaxPrice, setTempMaxPrice] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddToCart = async (item: any) => {
    setShowCartSuccess(true);
    if (isAuthenticated) {
      await addToCart(item, user?.id);
    }
  };

  const getFilteredAndSortedProducts = () => {
    let filtered = products;
    
    if (activeCategory !== 'All') {
      const catObj = categories.find(c => c.name === activeCategory);
      const catId = catObj ? catObj.id : null;
      filtered = products.filter(p => 
        p.category === activeCategory || (catId !== null && p.category === catId)
      );
    }
    
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(p => 
        (p.name && p.name.toLowerCase().includes(q)) || 
        (p.brand && p.brand.toLowerCase().includes(q))
      );
    }

    if (minPrice.trim() !== '') {
      filtered = filtered.filter(p => parseFloat(p.price || 0) >= parseFloat(minPrice));
    }
    if (maxPrice.trim() !== '') {
      filtered = filtered.filter(p => parseFloat(p.price || 0) <= parseFloat(maxPrice));
    }

    if (sortOrder === 'asc') {
      filtered = [...filtered].sort((a, b) => parseFloat(a.price || 0) - parseFloat(b.price || 0));
    } else if (sortOrder === 'desc') {
      filtered = [...filtered].sort((a, b) => parseFloat(b.price || 0) - parseFloat(a.price || 0));
    }

    return filtered;
  };

  const openFilter = () => {
    setTempSortOrder(sortOrder);
    setTempMinPrice(minPrice);
    setTempMaxPrice(maxPrice);
    setIsFilterVisible(true);
  };

  const applyFilter = () => {
    setSortOrder(tempSortOrder);
    setMinPrice(tempMinPrice);
    setMaxPrice(tempMaxPrice);
    setIsFilterVisible(false);
  };

  const clearFilter = () => {
    setTempSortOrder('default');
    setTempMinPrice('');
    setTempMaxPrice('');
  };

  const renderProduct = ({ item, index }: { item: any, index: number }) => (
    <AnimatedProductCard item={item} index={index} navigation={navigation} onAddToCart={handleAddToCart} />
  );

  return (
    <SafeAreaView style={styles.safeArea}>

      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <Search color={colors.textSecondary} size={20} />
          <TextInput 
            style={styles.searchInput}
            placeholder="Search products, brands..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <TouchableOpacity style={styles.filterButton} onPress={openFilter}>
          <SlidersHorizontal color={colors.white} size={20} />
          {(sortOrder !== 'default' || minPrice !== '' || maxPrice !== '') && (
             <View style={{ position: 'absolute', top: -5, right: -5, backgroundColor: '#EF4444', borderRadius: 10, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: 'white', fontSize: 10, fontWeight: 'bold' }}>!</Text>
             </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.categoriesWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
          <AnimatedCategoryChip 
            title="All" 
            isActive={activeCategory === 'All'} 
            onPress={() => setActiveCategory('All')} 
          />
          {categories.map((cat, index) => (
            <AnimatedCategoryChip 
              key={index}
              title={cat.name} 
              isActive={activeCategory === cat.name} 
              onPress={() => setActiveCategory(cat.name)} 
            />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={getFilteredAndSortedProducts()}
        renderItem={renderProduct}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
      />

      {/* Cart Success Modal */}
      <CartSuccessModal
        visible={showCartSuccess}
        onClose={() => setShowCartSuccess(false)}
        onViewCart={() => {
          setShowCartSuccess(false);
          navigation.navigate('Cart');
        }}
      />

      {/* Filter Modal */}
      <Modal visible={isFilterVisible} transparent animationType="slide" onRequestClose={() => setIsFilterVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filters & Sort</Text>
              <TouchableOpacity onPress={() => setIsFilterVisible(false)}>
                <X color={colors.text} size={24} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalBody}>
              <Text style={styles.filterSectionTitle}>Sort By Price</Text>
              <View style={styles.sortOptionsRow}>
                <TouchableOpacity 
                  style={[styles.sortOptionBtn, tempSortOrder === 'default' && styles.sortOptionBtnActive]}
                  onPress={() => setTempSortOrder('default')}
                >
                  <Text style={[styles.sortOptionText, tempSortOrder === 'default' && styles.sortOptionTextActive]}>Relevance</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.sortOptionBtn, tempSortOrder === 'asc' && styles.sortOptionBtnActive]}
                  onPress={() => setTempSortOrder('asc')}
                >
                  <Text style={[styles.sortOptionText, tempSortOrder === 'asc' && styles.sortOptionTextActive]}>Low to High</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.sortOptionBtn, tempSortOrder === 'desc' && styles.sortOptionBtnActive]}
                  onPress={() => setTempSortOrder('desc')}
                >
                  <Text style={[styles.sortOptionText, tempSortOrder === 'desc' && styles.sortOptionTextActive]}>High to Low</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.filterSectionTitle}>Price Range</Text>
              <View style={styles.priceInputRow}>
                <View style={styles.priceInputWrapper}>
                  <Text style={styles.currencyPrefix}>₹</Text>
                  <TextInput 
                    style={styles.priceInput}
                    placeholder="Min"
                    keyboardType="numeric"
                    value={tempMinPrice}
                    onChangeText={setTempMinPrice}
                  />
                </View>
                <Text style={styles.priceToText}>to</Text>
                <View style={styles.priceInputWrapper}>
                  <Text style={styles.currencyPrefix}>₹</Text>
                  <TextInput 
                    style={styles.priceInput}
                    placeholder="Max"
                    keyboardType="numeric"
                    value={tempMaxPrice}
                    onChangeText={setTempMaxPrice}
                  />
                </View>
              </View>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.clearBtn} onPress={clearFilter}>
                <Text style={styles.clearBtnText}>Clear All</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyBtn} onPress={applyFilter}>
                <Text style={styles.applyBtnText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  searchRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    height: 50,
    paddingHorizontal: 15,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    color: colors.text,
    fontSize: 15,
  },
  filterButton: {
    width: 50,
    height: 50,
    backgroundColor: colors.primary,
    borderRadius: 25,
    marginLeft: 15,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  categoriesWrapper: {
    marginBottom: 20,
  },
  categoriesScroll: {
    paddingHorizontal: 20,
  },
  categoryChip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: colors.white,
    borderRadius: 20,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  categoryTextActive: {
    color: colors.white,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  row: {
    justifyContent: 'space-between',
  },
  productCard: {
    width: (width - 48) / 2, // 2 columns with padding
    height: 240,
    backgroundColor: colors.white,
    borderRadius: 24,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  productImageBackground: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  ratingBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.text,
    marginLeft: 4,
  },
  glassFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255,255,255,0.85)',
    padding: 12,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productInfo: {
    flex: 1,
    marginRight: 8,
  },
  productName: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '800',
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '900',
  },
  addButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  addButtonText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 12,
    marginRight: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalBody: {
    marginBottom: 30,
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 12,
    marginTop: 10,
  },
  sortOptionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 10,
  },
  sortOptionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  sortOptionBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  sortOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  sortOptionTextActive: {
    color: '#fff',
  },
  priceInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    flex: 1,
    height: 50,
  },
  currencyPrefix: {
    fontSize: 16,
    color: '#94A3B8',
    marginRight: 8,
  },
  priceInput: {
    flex: 1,
    fontSize: 16,
    color: '#0F172A',
  },
  priceToText: {
    marginHorizontal: 16,
    color: '#64748B',
    fontWeight: '600',
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clearBtn: {
    flex: 1,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 12,
  },
  clearBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#64748B',
  },
  applyBtn: {
    flex: 2,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  applyBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
  },
});

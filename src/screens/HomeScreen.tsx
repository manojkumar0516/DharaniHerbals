import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image, TouchableOpacity,
  SafeAreaView, FlatList, Dimensions, Animated
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Plus, Star, Sparkles, Leaf, Search, Bell, User } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useProductStore } from '../store/useProductStore';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';
import { useSliderStore } from '../store/useSliderStore';
import CartSuccessModal from '../components/CartSuccessModal';

const { width } = Dimensions.get('window');

const getImageUrl = (url: string | any) => {
  if (!url) return { uri: 'https://via.placeholder.com/150' };
  if (typeof url !== 'string') return url;
  if (url.startsWith('http')) return { uri: url };
  if (url.startsWith('/media')) return { uri: `https://ungreased-repulsive-consuming.ngrok-free.dev${url}` };
  return { uri: `https://ungreased-repulsive-consuming.ngrok-free.dev/${url}` };
};

export default function HomeScreen() {
  const navigation = useNavigation<any>();
  const [activeBanner, setActiveBanner] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const { products, categories, isLoading, fetchData } = useProductStore();
  const { sliders, fetchSliders } = useSliderStore();
  const addToCart = useCartStore((state) => state.addToCart);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [showCartSuccess, setShowCartSuccess] = useState(false);

  useEffect(() => {
    fetchData();
    fetchSliders();
  }, []);

  // Get active sliders (all sliders from backend are active by default)
  const activeSliders = sliders.filter(slider => slider.is_active !== false);

  const handleAddToCart = async (item: any) => {
    setShowCartSuccess(true);
    if (isAuthenticated) {
      await addToCart(item, user?.id);
    }
  };

  // Auto-scroll logic for sliders
  useEffect(() => {
    if (activeSliders.length <= 1) return;

    const interval = setInterval(() => {
      let nextIndex = activeBanner + 1;
      if (nextIndex >= activeSliders.length) {
        nextIndex = 0;
      }
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      setActiveBanner(nextIndex);
    }, 3500);

    return () => clearInterval(interval);
  }, [activeBanner, activeSliders.length]);

  const handleScroll = (event: any) => {
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollPosition / width);
    if (index !== activeBanner && index >= 0 && index < activeSliders.length) {
      setActiveBanner(index);
    }
  };

  const renderBannerItem = ({ item }: { item: any }) => {
    const imageSource = item.image ? getImageUrl(item.image) : null;
    const title = item.title || item.overlay_text || 'Special Offer';
    const subtitle = item.subtitle || '';
    const badge = item.badge || 'New';

    return (
      <View style={{ width }}>
        <View style={styles.bannerShadowWrapper}>
          <View style={styles.bannerContainer}>
            {imageSource && (
              <Image source={imageSource} style={styles.bannerImage} />
            )}
            <View style={styles.bannerOverlay} />
            <View style={styles.bannerContent}>
              <View style={styles.bannerBadge}>
                <Sparkles color={colors.primary} size={14} />
                <Text style={styles.bannerBadgeText}>{badge}</Text>
              </View>
              <Text style={styles.bannerTitle}>{title}</Text>
              {subtitle ? (
                <Text style={styles.bannerSubtitle}>{subtitle}</Text>
              ) : null}
              <TouchableOpacity
                style={styles.shopNowBtn}
                onPress={() => {
                  navigation.navigate('Shop');
                }}
              >
                <Text style={styles.shopNowText}>Shop Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const AnimatedProductCard = ({ item, index }: { item: any, index: number }) => {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(20)).current;

    useEffect(() => {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        delay: index * 100,
        useNativeDriver: true,
      }).start();

      Animated.spring(translateY, {
        toValue: 0,
        friction: 5,
        tension: 40,
        delay: index * 100,
        useNativeDriver: true,
      }).start();
    }, [index]);

    return (
      <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY }] }}>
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
              onPress={() => handleAddToCart(item)}
            >
              <Text style={styles.addButtonText}>Add</Text>
              <Plus color={colors.white} size={14} />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderProduct = ({ item, index }: { item: any, index: number }) => (
    <AnimatedProductCard item={item} index={index} />
  );

  const AnimatedCategoryItem = ({ cat, index }: { cat: any, index: number }) => {
    const floatAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      const float = Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -5,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        })
      ]);

      const timer = setTimeout(() => {
        Animated.loop(float).start();
      }, index * 200);

      return () => clearTimeout(timer);
    }, [index]);

    return (
      <TouchableOpacity
        key={cat.id}
        style={styles.categoryRound}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('Shop', { category: cat.name })}
      >
        <Animated.View style={[styles.categoryRoundInner, { transform: [{ translateY: floatAnim }] }]}>
          <View style={styles.categoryIconRoundWrapper}>
            <Image
              source={getImageUrl(cat.image)}
              style={styles.categoryRoundImage}
            />
          </View>
        </Animated.View>
        <Text style={styles.categoryRoundText}>{cat.name}</Text>
      </TouchableOpacity>
    );
  };

  const hasSliders = activeSliders.length > 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Floating Search Bar */}
      <View style={styles.searchContainer}>
        <Search color={colors.textSecondary} size={20} style={styles.searchIcon} />
        <Text style={styles.searchText}>Search for herbal products...</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Dynamic Banner Section */}
        <View>
          {hasSliders ? (
            <>
              <FlatList
                ref={flatListRef}
                data={activeSliders}
                renderItem={renderBannerItem}
                keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                getItemLayout={(data, index) => ({
                  length: width,
                  offset: width * index,
                  index,
                })}
              />

              {/* Pagination Dots */}
              {activeSliders.length > 1 && (
                <View style={styles.paginationContainer}>
                  {activeSliders.map((_, index) => (
                    <View
                      key={index}
                      style={[
                        styles.dot,
                        activeBanner === index ? styles.activeDot : null
                      ]}
                    />
                  ))}
                </View>
              )}
            </>
          ) : (
            // Loading or empty state for sliders
            <View style={styles.bannerShadowWrapper}>
              <View style={styles.bannerContainer}>
                <Image
                  source={require('../assets/images/nature_hair_care.jpg')}
                  style={styles.bannerImage}
                />
                <View style={styles.bannerOverlay} />
                <View style={styles.bannerContent}>
                  <View style={styles.bannerBadge}>
                    <Sparkles color={colors.primary} size={14} />
                    <Text style={styles.bannerBadgeText}>Welcome!</Text>
                  </View>
                  <Text style={styles.bannerTitle}>Natural Products</Text>
                  <Text style={styles.bannerSubtitle}>Discover our herbal collection</Text>
                  <TouchableOpacity style={styles.shopNowBtn}>
                    <Text style={styles.shopNowText}>Shop Now</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Categories Grid */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Shop by Category</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesScroll} contentContainerStyle={{ paddingRight: 20 }}>
          {categories.map((cat, index) => (
            <AnimatedCategoryItem key={cat.id} cat={cat} index={index} />
          ))}
        </ScrollView>

        {/* Trending Products */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Trending Products</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Shop')}>
            <Text style={styles.seeAllText}>See All</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={products.slice(0, 4)}
          renderItem={renderProduct}
          keyExtractor={(item) => item.id?.toString()}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.productList}
        />

        {/* Handpicked Deals */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Handpicked Deals</Text>
        </View>

        <FlatList
          data={products.slice(4, 8)}
          renderItem={renderProduct}
          keyExtractor={(item) => item.id?.toString()}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.productList, { marginBottom: 30 }]}
        />

      </ScrollView>

      {/* Cart Success Modal */}
      <CartSuccessModal
        visible={showCartSuccess}
        onClose={() => setShowCartSuccess(false)}
        onViewCart={() => {
          setShowCartSuccess(false);
          navigation.navigate('Cart');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingBottom: 20,
    paddingTop: 10,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 5,
    height: 52,
    borderRadius: 26,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchText: {
    color: colors.textSecondary,
    fontSize: 15,
    flex: 1,
  },
  bannerShadowWrapper: {
    marginHorizontal: 20,
    marginTop: 10,
    height: 190,
    borderRadius: 28,
    backgroundColor: '#fff',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  bannerContainer: {
    flex: 1,
    borderRadius: 28,
    overflow: 'hidden',
    position: 'relative',
  },
  bannerImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  bannerOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 28,
  },
  bannerContent: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    zIndex: 2,
  },
  bannerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  bannerBadgeText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 6,
    letterSpacing: 0.5,
  },
  bannerTitle: {
    color: colors.white,
    fontSize: 28,
    fontWeight: '900',
    marginBottom: 4,
    letterSpacing: -1,
  },
  bannerSubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    marginBottom: 16,
    fontWeight: '500',
  },
  shopNowBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    alignSelf: 'flex-start',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  shopNowText: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 14,
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.1)',
    marginHorizontal: 4,
  },
  activeDot: {
    width: 20,
    backgroundColor: colors.primary,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    marginTop: 25,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.5,
  },
  seeAllText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 2,
  },
  categoriesScroll: {
    paddingLeft: 20,
    marginBottom: 10,
  },
  categoryRound: {
    marginRight: 20,
    alignItems: 'center',
    width: 72,
  },
  categoryRoundInner: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.1)',
    marginBottom: 8,
  },
  categoryIconRoundWrapper: {
    width: 62,
    height: 62,
    borderRadius: 31,
    overflow: 'hidden',
  },
  categoryRoundImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  categoryRoundText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  productList: {
    paddingLeft: 20,
    paddingBottom: 25,
  },
  productCard: {
    width: 180,
    height: 240,
    backgroundColor: colors.white,
    borderRadius: 24,
    marginRight: 16,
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
    ...StyleSheet.absoluteFill,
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
});
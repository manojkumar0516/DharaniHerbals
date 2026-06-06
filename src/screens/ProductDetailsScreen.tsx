import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, Dimensions, StatusBar, Animated, Platform, FlatList } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { ShoppingCart, Star, Heart, ArrowLeft, ShieldCheck, Truck, Leaf, ChevronRight, Check, ChevronLeft } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';
import CartSuccessModal from '../components/CartSuccessModal';

const HEADER_HEIGHT = 60;

const { width, height } = Dimensions.get('window');

// Responsive carousel height: 115% of screen width for taller product images
const CAROUSEL_HEIGHT_RATIO = 1.15;
const IMAGE_HEIGHT = width * CAROUSEL_HEIGHT_RATIO;

// Helper function to get product images
const getProductImages = (product: any) => {
  // You can customize this based on your product data structure
  // For now, we'll generate 4 images using the main image as base
  const baseImage = product.image;
  const imageBaseUrl = typeof baseImage === 'string' && baseImage.startsWith('http')
    ? baseImage.substring(0, baseImage.lastIndexOf('.'))
    : 'https://via.placeholder.com/400';

  const extension = typeof baseImage === 'string' && baseImage.includes('.')
    ? baseImage.substring(baseImage.lastIndexOf('.'))
    : '.jpg';

  // If product has multiple images in its data, use them
  if (product.images && Array.isArray(product.images) && product.images.length > 0) {
    return product.images.slice(0, 4);
  }

  // Otherwise generate variation images based on the main image
  // In a real app, you'd have actual images from your backend
  return [
    baseImage,
    product.image2 || baseImage,
    product.image3 || baseImage,
    product.image4 || baseImage,
  ].filter(Boolean).slice(0, 4);
};

export default function ProductDetailsScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { product } = route.params;

  const addToCart = useCartStore((state) => state.addToCart);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [showCartSuccess, setShowCartSuccess] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  // Get product images
  const productImages = getProductImages(product);

  // Animations
  const scrollY = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(height)).current;
  const btnScaleAnim = useRef(new Animated.Value(1)).current;
  const heartScaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(slideUpAnim, {
      toValue: 0,
      tension: 40,
      friction: 7,
      useNativeDriver: true,
    }).start();

    // Auto-scroll carousel every 3 seconds
    const interval = setInterval(() => {
      if (productImages.length > 1) {
        let nextIndex = activeImageIndex + 1;
        if (nextIndex >= productImages.length) {
          nextIndex = 0;
        }
        flatListRef.current?.scrollToIndex({
          index: nextIndex,
          animated: true,
        });
        setActiveImageIndex(nextIndex);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [activeImageIndex, productImages.length]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigation.navigate('Login');
      return;
    }

    Animated.sequence([
      Animated.timing(btnScaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(btnScaleAnim, {
        toValue: 1,
        friction: 4,
        tension: 100,
        useNativeDriver: true,
      })
    ]).start();

    await addToCart(product, user?.id);
    setTimeout(() => {
      setShowCartSuccess(true);
    }, 200);
  };

  const toggleWishlist = () => {
    setIsWishlisted(!isWishlisted);
    Animated.sequence([
      Animated.timing(heartScaleAnim, { toValue: 0.8, duration: 100, useNativeDriver: true }),
      Animated.spring(heartScaleAnim, { toValue: 1.2, friction: 3, tension: 40, useNativeDriver: true }),
      Animated.spring(heartScaleAnim, { toValue: 1, friction: 4, tension: 40, useNativeDriver: true })
    ]).start();
  };

  const onScrollEnd = (event: any) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / width);
    if (index !== activeImageIndex && index >= 0 && index < productImages.length) {
      setActiveImageIndex(index);
    }
  };

  const renderImageItem = ({ item, index }: { item: any, index: number }) => (
    <View style={styles.imageSlide}>
      <Image
        source={typeof item === 'string' ? { uri: item } : item}
        style={styles.carouselImage}
        resizeMode="contain"
      />
    </View>
  );

  const renderThumbnail = (image: any, index: number) => (
    <TouchableOpacity
      key={index}
      style={[
        styles.thumbnailItem,
        activeImageIndex === index && styles.activeThumbnail
      ]}
      onPress={() => {
        flatListRef.current?.scrollToIndex({ index, animated: true });
        setActiveImageIndex(index);
      }}
    >
      <Image
        source={typeof image === 'string' ? { uri: image } : image}
        style={styles.thumbnailImage}
        resizeMode="cover"
      />
    </TouchableOpacity>
  );

  // Interpolations for parallax and header
  const imageTranslateY = scrollY.interpolate({
    inputRange: [-100, 0, IMAGE_HEIGHT],
    outputRange: [-50, 0, IMAGE_HEIGHT * 0.3],
    extrapolate: 'clamp',
  });

  const imageScale = scrollY.interpolate({
    inputRange: [-100, 0],
    outputRange: [1.2, 1],
    extrapolateLeft: 'extend',
    extrapolateRight: 'clamp',
  });

  const headerOpacity = scrollY.interpolate({
    inputRange: [IMAGE_HEIGHT * 0.3, IMAGE_HEIGHT * 0.5],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  // Calculate a fake original price for display (20% higher)
  const numericPrice = parseFloat(product.price) || 0;
  const originalPrice = (numericPrice * 1.2).toFixed(2);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Dynamic Header */}
      <Animated.View style={[styles.headerBg, { opacity: headerOpacity }]} />
      <View style={styles.floatingHeader}>
        <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <ArrowLeft color={colors.text} size={22} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('Cart')} activeOpacity={0.8}>
          <ShoppingCart color={colors.text} size={22} />
        </TouchableOpacity>
      </View>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollContent}
      >

        {/* Image Carousel Section */}
        <Animated.View
          style={[
            styles.carouselContainer,
            { transform: [{ translateY: imageTranslateY }, { scale: imageScale }] }
          ]}
        >
          <FlatList
            ref={flatListRef}
            data={productImages}
            renderItem={renderImageItem}
            keyExtractor={(_, index) => `image-${index}`}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScrollEnd}
            style={styles.carousel}
          />

          {/* Gradient Overlay */}
          <View style={styles.imageGradientOverlay} />

          {/* Image Counter Badge */}
          {productImages.length > 1 && (
            <View style={styles.imageCounter}>
              <Text style={styles.imageCounterText}>
                {activeImageIndex + 1} / {productImages.length}
              </Text>
            </View>
          )}

          {/* Manual Navigation Arrows */}
          {productImages.length > 1 && (
            <>
              <TouchableOpacity
                style={[styles.navArrow, styles.navArrowLeft]}
                onPress={() => {
                  let prevIndex = activeImageIndex - 1;
                  if (prevIndex < 0) prevIndex = productImages.length - 1;
                  flatListRef.current?.scrollToIndex({ index: prevIndex, animated: true });
                  setActiveImageIndex(prevIndex);
                }}
              >
                <ChevronLeft color={colors.white} size={24} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.navArrow, styles.navArrowRight]}
                onPress={() => {
                  let nextIndex = activeImageIndex + 1;
                  if (nextIndex >= productImages.length) nextIndex = 0;
                  flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
                  setActiveImageIndex(nextIndex);
                }}
              >
                <ChevronRight color={colors.white} size={24} />
              </TouchableOpacity>
            </>
          )}
        </Animated.View>

        {/* Floating Content Sheet */}
        <Animated.View style={[styles.contentSheet, { transform: [{ translateY: slideUpAnim }] }]}>
          <View style={styles.dragIndicatorWrapper}>
            <View style={styles.dragPill} />
          </View>

          {/* Thumbnail Row moved inside sheet for clean alignment */}
          {productImages.length > 1 && (
            <View style={styles.thumbnailRow}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.thumbnailScrollContent}
              >
                {productImages.map((image, index) => renderThumbnail(image, index))}
              </ScrollView>
            </View>
          )}

          <View style={styles.topInfoRow}>
            <View style={styles.badgeContainer}>
              <Text style={styles.brandBadge}>{product.brand || 'Herbal'}</Text>
            </View>
            <View style={styles.ratingBadge}>
              <Star color="#F59E0B" size={14} fill="#F59E0B" />
              <Text style={styles.ratingText}>4.9</Text>
              <Text style={styles.reviewCount}>(2.1k reviews)</Text>
            </View>
          </View>

          <Text style={styles.productName}>{product.name}</Text>

          <View style={styles.priceContainer}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Text style={styles.currencySymbol}>₹</Text>
              <Text style={styles.productPrice}>{numericPrice}</Text>
              <Text style={styles.originalPrice}>₹{originalPrice}</Text>
            </View>
            <View style={styles.discountPill}>
              <Text style={styles.discountText}>20% OFF</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Product Description</Text>
          <Text style={styles.descriptionText}>{product.description}</Text>

          {/* Premium Benefits Row */}
          <View style={styles.premiumBenefitsRow}>
            <View style={styles.premiumBenefitItem}>
              <View style={styles.premiumIconCircle}>
                <ShieldCheck color={colors.primary} size={22} />
              </View>
              <Text style={styles.premiumBenefitTitle}>Authentic</Text>
              <Text style={styles.premiumBenefitSub}>100% Original</Text>
            </View>
            <View style={styles.premiumBenefitItem}>
              <View style={styles.premiumIconCircle}>
                <Leaf color={colors.primary} size={22} />
              </View>
              <Text style={styles.premiumBenefitTitle}>Organic</Text>
              <Text style={styles.premiumBenefitSub}>Pure extracts</Text>
            </View>
            <View style={styles.premiumBenefitItem}>
              <View style={styles.premiumIconCircle}>
                <Truck color={colors.primary} size={22} />
              </View>
              <Text style={styles.premiumBenefitTitle}>Delivery</Text>
              <Text style={styles.premiumBenefitSub}>Fast & Free</Text>
            </View>
          </View>

          {/* Specifications Box */}
          <View style={styles.specsBox}>
            <Text style={styles.specsTitle}>Specifications</Text>
            <View style={styles.specRow}>
              <Text style={styles.specLabel}>Category</Text>
              <Text style={styles.specValue}>{product.category}</Text>
            </View>
            <View style={styles.specRow}>
              <Text style={styles.specLabel}>Size / Volume</Text>
              <Text style={styles.specValue}>Standard Edition</Text>
            </View>
            <View style={[styles.specRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
              <Text style={styles.specLabel}>Availability</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={styles.statusDot} />
                <Text style={[styles.specValue, { color: '#059669' }]}>In Stock</Text>
              </View>
            </View>
          </View>

        </Animated.View>
      </Animated.ScrollView>

      {/* Ultra Sticky Bottom Action Bar */}
      <View style={styles.ultraFooter}>
        <Animated.View style={{ transform: [{ scale: heartScaleAnim }] }}>
          <TouchableOpacity style={styles.wishlistBtn} onPress={toggleWishlist} activeOpacity={0.8}>
            <Heart
              color={isWishlisted ? '#EF4444' : colors.textSecondary}
              size={24}
              fill={isWishlisted ? '#EF4444' : 'transparent'}
            />
          </TouchableOpacity>
        </Animated.View>
        <Animated.View style={{ flex: 1, transform: [{ scale: btnScaleAnim }] }}>
          <TouchableOpacity
            style={styles.ultraAddToCartBtn}
            onPress={handleAddToCart}
            activeOpacity={0.9}
          >
            <Text style={styles.ultraAddToCartText}>Add to Cart</Text>
            <View style={styles.ultraAddToCartPriceContainer}>
              <Text style={styles.ultraAddToCartPrice}>₹{numericPrice}</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>
      </View>

      <CartSuccessModal
        visible={showCartSuccess}
        onClose={() => setShowCartSuccess(false)}
        onViewCart={() => {
          setShowCartSuccess(false);
          navigation.navigate('Cart');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: HEADER_HEIGHT,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    zIndex: 9,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  floatingHeader: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 45 : 30,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  headerIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  scrollContent: {
    paddingBottom: 130,
  },
  carouselContainer: {
    width: '100%',
    height: IMAGE_HEIGHT,
    position: 'relative',
  },
  carousel: {
    flex: 1,
  },
  imageSlide: {
    width: width,
    height: IMAGE_HEIGHT,
  },
  carouselImage: {
    width: '100%',
    height: '100%',
  },
  imageGradientOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  imageCounter: {
    position: 'absolute',
    bottom: 40,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    zIndex: 5,
  },
  imageCounterText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  navArrow: {
    position: 'absolute',
    top: '50%',
    transform: [{ translateY: -25 }],
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  navArrowLeft: {
    left: 16,
  },
  navArrowRight: {
    right: 16,
  },
  thumbnailRow: {
    marginTop: 0,
    marginBottom: 20,
    zIndex: 15,
  },
  thumbnailScrollContent: {
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  thumbnailItem: {
    width: width * 0.2,
    height: width * 0.2,
    borderRadius: 8,
    marginHorizontal: 6,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  activeThumbnail: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  contentSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    minHeight: height * 0.6,
    marginTop: -30,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 15,
  },
  dragIndicatorWrapper: {
    alignItems: 'center',
    marginBottom: 20,
  },
  dragPill: {
    width: 48,
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
  },
  topInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badgeContainer: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  brandBadge: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    marginLeft: 6,
  },
  reviewCount: {
    fontSize: 13,
    color: '#94A3B8',
    marginLeft: 4,
    fontWeight: '500',
  },
  productName: {
    fontSize: 30,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 16,
    letterSpacing: -0.5,
    lineHeight: 38,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
    marginRight: 4,
  },
  productPrice: {
    fontSize: 36,
    fontWeight: '900',
    color: colors.primary,
    letterSpacing: -1,
  },
  originalPrice: {
    fontSize: 18,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
    marginLeft: 12,
    fontWeight: '600',
  },
  discountPill: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  discountText: {
    color: '#EF4444',
    fontWeight: '800',
    fontSize: 12,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  descriptionText: {
    fontSize: 16,
    color: '#475569',
    lineHeight: 26,
    marginBottom: 32,
    fontWeight: '400',
  },
  premiumBenefitsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 20,
    borderRadius: 24,
    marginBottom: 32,
  },
  premiumBenefitItem: {
    alignItems: 'center',
    flex: 1,
  },
  premiumIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  premiumBenefitTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  premiumBenefitSub: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },
  specsBox: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 20,
    padding: 20,
  },
  specsTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 16,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  specLabel: {
    fontSize: 15,
    color: '#64748B',
    fontWeight: '500',
  },
  specValue: {
    fontSize: 15,
    color: '#0F172A',
    fontWeight: '700',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  ultraFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 10,
  },
  wishlistBtn: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  ultraAddToCartBtn: {
    flex: 1,
    height: 60,
    backgroundColor: colors.primary,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  ultraAddToCartText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '800',
  },
  ultraAddToCartPriceContainer: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  ultraAddToCartPrice: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '900',
  },
});
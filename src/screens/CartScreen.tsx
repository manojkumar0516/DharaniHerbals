import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, SafeAreaView, ActivityIndicator, Alert, Animated } from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { Minus, Plus, Trash2, ShoppingCart, ArrowRight } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';
import SuccessModal from '../components/SuccessModal';

const getImageUrl = (url: string | any) => {
  if (!url) return { uri: 'https://via.placeholder.com/150' };
  if (typeof url !== 'string') return url;
  if (url.startsWith('http')) return { uri: url };
  return { uri: `https://ungreased-repulsive-consuming.ngrok-free.dev${url.startsWith('/') ? '' : '/'}${url}` };
};

export default function CartScreen() {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const { items, isLoading, fetchCart, increaseQuantity, decreaseQuantity, removeFromCart, getTotalPrice } = useCartStore();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [showCheckoutSuccess, setShowCheckoutSuccess] = useState(false);

  useEffect(() => {
    if (isFocused && isAuthenticated && user?.id) {
      fetchCart(user.id);
    }
  }, [isFocused, isAuthenticated, user?.id]);

  const AnimatedQtyBtn = ({ onPress, disabled, children, style }: any) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const handlePressIn = () => {
      if (disabled) return;
      Animated.spring(scaleAnim, { toValue: 0.8, useNativeDriver: true }).start();
    };

    const handlePressOut = () => {
      if (disabled) return;
      Animated.spring(scaleAnim, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();
    };

    return (
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableOpacity
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={style}
          disabled={disabled}
          activeOpacity={0.9}
        >
          {children}
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const AnimatedCheckoutBtn = ({ isLoading, disabled, onPress }: any) => {
    const pulseAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      if (!disabled && !isLoading) {
        const pulse = Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.03, duration: 1000, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true })
        ]);
        Animated.loop(pulse).start();
      } else {
        pulseAnim.setValue(1);
      }
    }, [disabled, isLoading]);

    return (
      <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
        <TouchableOpacity 
          style={styles.checkoutBtn} 
          disabled={disabled}
          onPress={onPress}
          activeOpacity={0.9}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Text style={styles.checkoutText}>Proceed to Checkout</Text>
              <ArrowRight color={colors.white} size={20} />
            </>
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderCartItem = ({ item }: { item: any }) => {
    const name = item.product_name || item.product?.name || item.name;
    const image = item.product_image || item.product?.image || item.image;
    const price = item.price || item.product?.price;
    
    return (
      <View style={styles.cartItem}>
        <View style={styles.itemImageContainer}>
          <Image source={getImageUrl(image)} style={styles.itemImage} />
        </View>
        <View style={styles.itemDetails}>
          <Text style={styles.itemName} numberOfLines={2}>{name}</Text>
          <Text style={styles.itemPrice}>₹{price}</Text>
          
          <View style={styles.actionRow}>
            <View style={styles.quantityContainer}>
              <AnimatedQtyBtn onPress={() => decreaseQuantity(item)} style={styles.qtyBtn} disabled={isLoading}>
                <Minus color={colors.text} size={14} />
              </AnimatedQtyBtn>
              <Text style={styles.qtyText}>{item.quantity}</Text>
              <AnimatedQtyBtn onPress={() => increaseQuantity(item)} style={styles.qtyBtn} disabled={isLoading}>
                <Plus color={colors.text} size={14} />
              </AnimatedQtyBtn>
            </View>
            <TouchableOpacity onPress={() => removeFromCart(item.id)} style={styles.deleteBtn} disabled={isLoading}>
              <Trash2 color={colors.error} size={20} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Cart</Text>
      </View>

      {!isAuthenticated ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <ShoppingCart size={48} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Login to View Cart</Text>
          <Text style={styles.emptySubtitle}>You need to be logged in to manage your shopping cart.</Text>
          <TouchableOpacity 
            style={styles.shopNowBtn}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.shopNowText}>Login / Sign Up</Text>
            <ArrowRight color={colors.white} size={20} style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </View>
      ) : isLoading && items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Image 
            source={require('../assets/images/Tom&JerryLoading.gif')} 
            style={{ width: 140, height: 140, alignSelf: 'center' }}
            resizeMode="contain"
          />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <ShoppingCart size={48} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySubtitle}>Looks like you haven't added anything to your cart yet.</Text>
          <TouchableOpacity 
            style={styles.shopNowBtn}
            onPress={() => navigation.navigate('Shop')}
          >
            <Text style={styles.shopNowText}>Start Shopping</Text>
            <ArrowRight color={colors.white} size={20} style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            renderItem={renderCartItem}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
          <View style={styles.floatingCheckoutFooter}>
            <View style={styles.totalContainer}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalPrice}>₹{getTotalPrice()}</Text>
            </View>
            <AnimatedCheckoutBtn 
              isLoading={isLoading} 
              disabled={isLoading || items.length === 0} 
              onPress={() => setShowCheckoutSuccess(true)} 
            />
          </View>
        </>
      )}

      {/* Checkout Success Modal */}
      <SuccessModal
        visible={showCheckoutSuccess}
        title="Payment Successful 🎉"
        message="Your order has been placed successfully! It will be shipped shortly."
        buttonText="Back to Home"
        onClose={() => {
          setShowCheckoutSuccess(false);
          navigation.navigate('Home');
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
  header: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#F8FAFC',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  emptyIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  shopNowBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  shopNowText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  listContent: {
    padding: 20,
    paddingTop: 10,
    paddingBottom: 120, // space for floating checkout
  },
  cartItem: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    padding: 12,
    borderRadius: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 5,
    alignItems: 'center',
  },
  itemImageContainer: {
    width: 90,
    height: 90,
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    overflow: 'hidden',
  },
  itemImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  itemDetails: {
    flex: 1,
    marginLeft: 16,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 4,
  },
  qtyBtn: {
    width: 32,
    height: 32,
    backgroundColor: colors.white,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  qtyText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginHorizontal: 16,
  },
  deleteBtn: {
    padding: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
  },
  floatingCheckoutFooter: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 16,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  totalContainer: {
    justifyContent: 'center',
    marginRight: 15,
  },
  totalLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
    marginBottom: 2,
  },
  totalPrice: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  checkoutBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 20,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
  },
  checkoutText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '700',
    marginRight: 8,
  },
});

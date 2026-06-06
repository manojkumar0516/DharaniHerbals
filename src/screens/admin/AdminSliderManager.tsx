import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Image,
    Alert,
    ActivityIndicator,
    FlatList,
    SafeAreaView,
    StatusBar,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import {
    Trash2,
    Image as ImageIcon,
    Save,
    RefreshCw,
    ArrowLeft,
} from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { useSliderStore } from '../../store/useSliderStore';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';

const BASE_URL = 'https://ungreased-repulsive-consuming.ngrok-free.dev';

export default function AdminSliderManager() {
    const navigation = useNavigation();
    const { sliders, isLoading, fetchSliders, addSlider, deleteSlider } = useSliderStore();
    const [selectedImage, setSelectedImage] = useState<any>(null);
    const [title, setTitle] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        fetchSliders();
    }, []);

    const pickImage = () => {
        launchImageLibrary(
            {
                mediaType: 'photo',
                includeBase64: false,
                quality: 0.8,
            },
            (response) => {
                if (response.didCancel) {
                    console.log('User cancelled image picker');
                } else if (response.errorCode) {
                    Alert.alert('Error', 'Failed to select image');
                } else if (response.assets && response.assets[0]) {
                    const asset = response.assets[0];
                    setSelectedImage({
                        uri: asset.uri,
                        type: asset.type || 'image/jpeg',
                        name: asset.fileName || `slider_${Date.now()}.jpg`,
                    });
                }
            }
        );
    };

    const handleSubmit = async () => {
        if (!title.trim()) {
            Alert.alert('Error', 'Please enter title');
            return;
        }

        if (!selectedImage) {
            Alert.alert('Error', 'Please select an image');
            return;
        }

        setIsSubmitting(true);

        try {
            await addSlider({
                overlay_text: title,
                imageFile: selectedImage
            });
            Alert.alert('Success', 'Slider added successfully');
            // Clear form
            setSelectedImage(null);
            setTitle('');
            await fetchSliders();
        } catch (error: any) {
            Alert.alert('Error', error?.message || 'Failed to save slider');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = (slider: any) => {
        Alert.alert(
            'Delete Slider',
            'Are you sure you want to delete this slider?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteSlider(slider.id.toString());
                            await fetchSliders();
                            Alert.alert('Success', 'Slider deleted successfully');
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete slider');
                        }
                    },
                },
            ]
        );
    };

    const renderSliderItem = ({ item }: { item: any }) => (
        <View style={styles.sliderCard}>
            <Image
                source={{ uri: item.image?.startsWith('http') ? item.image : `${BASE_URL}${item.image}` }}
                style={styles.sliderImage}
            />
            <View style={styles.sliderInfo}>
                <Text style={styles.sliderTitle}>{item.overlay_text || 'No title'}</Text>
            </View>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                <Trash2 size={20} color="#EF4444" />
            </TouchableOpacity>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <ArrowLeft color={colors.text} size={24} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Slider Manager</Text>
                <View style={{ width: 40 }} />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                >
                    {/* Add New Slider Section - Always Visible */}
                    <View style={styles.addSection}>
                        <Text style={styles.sectionTitle}>Add New Slider</Text>

                        {/* Image Picker */}
                        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
                            {selectedImage ? (
                                <Image source={{ uri: selectedImage.uri }} style={styles.previewImage} />
                            ) : (
                                <View style={styles.imagePlaceholder}>
                                    <ImageIcon size={50} color="#CBD5E1" />
                                    <Text style={styles.imagePlaceholderText}>Tap to select image</Text>
                                </View>
                            )}
                        </TouchableOpacity>

                        {/* Title Input */}
                        <TextInput
                            style={styles.titleInput}
                            value={title}
                            onChangeText={setTitle}
                            placeholder="Enter title"
                            placeholderTextColor="#94A3B8"
                        />

                        {/* Submit Button */}
                        <TouchableOpacity
                            style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
                            onPress={handleSubmit}
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <ActivityIndicator color={colors.white} size="small" />
                            ) : (
                                <>
                                    <Save color={colors.white} size={20} />
                                    <Text style={styles.submitButtonText}>Publish Slider</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>

                    {/* Divider */}
                    <View style={styles.divider}>
                        <View style={styles.dividerLine} />
                        <Text style={styles.dividerText}>All Sliders</Text>
                        <View style={styles.dividerLine} />
                    </View>

                    {/* Refresh Button */}
                    <TouchableOpacity style={styles.refreshBtn} onPress={fetchSliders}>
                        <RefreshCw color={colors.primary} size={18} />
                        <Text style={styles.refreshText}>Refresh List</Text>
                    </TouchableOpacity>

                    {/* Sliders List */}
                    {isLoading ? (
                        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
                    ) : (
                        <FlatList
                            data={sliders}
                            renderItem={renderSliderItem}
                            keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
                            contentContainerStyle={styles.listContainer}
                            scrollEnabled={false}
                            ListEmptyComponent={
                                <View style={styles.emptyContainer}>
                                    <ImageIcon size={48} color="#CBD5E1" />
                                    <Text style={styles.emptyText}>No sliders yet</Text>
                                    <Text style={styles.emptySubtext}>Add your first slider above</Text>
                                </View>
                            }
                        />
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    keyboardView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 30,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        backgroundColor: colors.white,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text,
    },
    addSection: {
        backgroundColor: colors.white,
        margin: 16,
        padding: 20,
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 3,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: colors.text,
        marginBottom: 16,
    },
    imagePicker: {
        width: '100%',
        height: 200,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: '#F1F5F9',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderStyle: 'dashed',
    },
    previewImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    imagePlaceholder: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    imagePlaceholderText: {
        marginTop: 12,
        color: colors.textSecondary,
        fontSize: 14,
    },
    titleInput: {
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        backgroundColor: '#F8FAFC',
        marginBottom: 16,
    },
    submitButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
        padding: 16,
        borderRadius: 12,
        gap: 8,
    },
    submitButtonDisabled: {
        opacity: 0.7,
    },
    submitButtonText: {
        color: colors.white,
        fontSize: 16,
        fontWeight: '800',
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 16,
        marginVertical: 20,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#E2E8F0',
    },
    dividerText: {
        marginHorizontal: 16,
        fontSize: 14,
        color: colors.textSecondary,
        fontWeight: '600',
    },
    refreshBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 8,
        marginBottom: 12,
    },
    refreshText: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: '600',
    },
    loader: {
        paddingVertical: 40,
    },
    listContainer: {
        paddingHorizontal: 16,
        paddingBottom: 20,
    },
    sliderCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white,
        borderRadius: 12,
        marginBottom: 12,
        padding: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 3,
    },
    sliderImage: {
        width: 60,
        height: 60,
        borderRadius: 8,
    },
    sliderInfo: {
        flex: 1,
        paddingHorizontal: 12,
    },
    sliderTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
    },
    deleteBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 40,
    },
    emptyText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
        marginTop: 16,
    },
    emptySubtext: {
        fontSize: 14,
        color: colors.textSecondary,
        marginTop: 8,
    },
});
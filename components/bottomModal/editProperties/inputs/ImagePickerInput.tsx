import * as ImagePicker from 'expo-image-picker';
import { Text, View, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { editPropsStyles as styles } from '@/components/bottomModal/editProperties/styles';
import { PressableScale } from '@/components/common/PressableScale';
import { colors } from '@/constants/theme';

interface Props {
    value: string;
    onChange: (uri: string) => void;
}

export function ImagePickerInput({ value, onChange }: Props) {
    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: false,
            quality: 1,
        });
        if (!result.canceled && result.assets[0]) {
            onChange(result.assets[0].uri);
        }
    };

    return (
        <View style={styles.imagePicker}>
            {value ? (
                <Image source={{ uri: value }} style={styles.imagePreview} resizeMode="cover" />
            ) : null}
            <PressableScale
                accessibilityRole="button"
                onPress={pickImage}
                style={styles.imageButton}
            >
                <Ionicons name="images-outline" size={18} color={colors.text} />
                <Text style={styles.imageButtonText}>{value ? 'Change image' : 'Choose from gallery'}</Text>
            </PressableScale>
        </View>
    );
}

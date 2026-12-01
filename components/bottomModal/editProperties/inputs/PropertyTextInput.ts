import { Platform, TextInput } from 'react-native';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';

// React Native Web lacks the input focus API used by BottomSheetTextInput.
export const PropertyTextInput = Platform.OS === 'web' ? TextInput : BottomSheetTextInput;

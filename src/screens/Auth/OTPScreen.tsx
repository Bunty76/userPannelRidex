import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ActivityIndicator, Alert, TouchableOpacity, KeyboardAvoidingView, Platform, SafeAreaView } from 'react-native';
import { useDispatch } from 'react-redux';
import { setToken } from '../../store/slices/authSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../../services/api';

const OTPScreen = ({ route, navigation }: any) => {
  const { phone } = route.params;
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();

  const handleVerify = async () => {
    if (!otp) {
      Alert.alert('Error', 'Please enter OTP');
      return;
    }
    
    setLoading(true);
    try {
      const res = await authService.verifyOtp(phone, otp);
      
      if (res.data.isNewUser) {
        // User doesn't exist, go to registration
        navigation.navigate('Register', { phone });
      } else {
        // User exists, save token and login
        if (res.data.token) {
          await AsyncStorage.setItem('userToken', res.data.token);
          dispatch(setToken(res.data.token));
        } else {
          throw new Error('Token missing from response');
        }
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <View style={styles.content}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>

          <View style={styles.headerContainer}>
            <Text style={styles.title}>Verify OTP</Text>
            <Text style={styles.subtitle}>Enter the 4-digit code sent to +91 {phone}</Text>
          </View>
          
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="0 0 0 0"
              placeholderTextColor="#D1D5DB"
              keyboardType="number-pad"
              value={otp}
              onChangeText={setOtp}
              maxLength={4}
            />
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#2563EB" />
            </View>
          ) : (
            <TouchableOpacity style={styles.button} onPress={handleVerify} activeOpacity={0.8}>
              <Text style={styles.buttonText}>Verify & Proceed</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.resendContainer}>
            <Text style={styles.resendText}>Didn't receive the code? <Text style={styles.resendLink}>Resend</Text></Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: { 
    flex: 1, 
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 24,
    paddingVertical: 10,
    paddingRight: 10,
    zIndex: 10,
  },
  backButtonText: {
    fontSize: 16,
    color: '#4B5563',
    fontWeight: '500',
  },
  headerContainer: {
    marginBottom: 40,
    marginTop: 40,
  },
  title: { 
    fontSize: 32, 
    fontWeight: '800', 
    color: '#111827',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
  },
  inputContainer: {
    marginBottom: 40,
  },
  input: { 
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5, 
    borderColor: '#E5E7EB', 
    paddingVertical: 16,
    borderRadius: 16, 
    fontSize: 32, 
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    letterSpacing: 16,
  },
  loadingContainer: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  button: {
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 24,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  resendContainer: {
    alignItems: 'center',
  },
  resendText: {
    fontSize: 14,
    color: '#6B7280',
  },
  resendLink: {
    color: '#2563EB',
    fontWeight: '600',
  }
});

export default OTPScreen;

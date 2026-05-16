import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  PermissionsAndroid,
  Platform,
  Alert,
  Dimensions,
  TextInput,
  ActivityIndicator,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useDispatch } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import Geolocation from 'react-native-geolocation-service';
import { rideService } from '../../services/api';
import MapViewDirections from 'react-native-maps-directions';
import { GOOGLE_MAPS_API_KEY } from '@env';

const { width, height } = Dimensions.get('window');

const HomeScreen = () => {
  const dispatch = useDispatch();
  const [location, setLocation] = useState<any>(null);
  const [pickup, setPickup] = useState('');
  const [drop, setDrop] = useState('');
  const [loadingRide, setLoadingRide] = useState(false);
  const [estimates, setEstimates] = useState<any>(null);
  const [selectedVehicle, setSelectedVehicle] = useState('economy');
  const [loadingEstimates, setLoadingEstimates] = useState(false);
  const mapRef = React.useRef<MapView>(null);
  const [routeCoords, setRouteCoords] = useState<any[]>([]);
  const [showRoute, setShowRoute] = useState(false);
  const [routeInfo, setRouteInfo] = useState<any>(null);

  // Ride tracking states
  const [activeRide, setActiveRide] = useState<any>(null);

  useEffect(() => {
    requestLocationPermission();
  }, []);

  useEffect(() => {
    // Polling logic when a ride is active (Pending, Accepted, or Started)
    const isRideActive = activeRide && ['PENDING', 'ACCEPTED', 'STARTED', 'ARRIVED'].includes(activeRide.status);
    
    if (isRideActive) {
      const interval = setInterval(async () => {
        try {
          const res = await rideService.getRide(activeRide._id);
          const newRide = res.data;
          
          if (newRide.status !== activeRide.status) {
            if (newRide.status === 'ACCEPTED') {
              Alert.alert('Ride Accepted!', `Your driver is on the way. OTP: ${newRide.otp}`);
            } else if (newRide.status === 'ARRIVED') {
              Alert.alert('Driver Arrived', 'Your driver has arrived at the pickup location.');
            } else if (newRide.status === 'STARTED') {
              Alert.alert('Ride Started', 'You are now on your way to the destination.');
            } else if (newRide.status === 'COMPLETED') {
              Alert.alert('Ride Completed', 'You have arrived at your destination.');
              setActiveRide(null);
              setPickup('Current Location');
              setDrop('');
              setEstimates(null);
              setShowRoute(false);
              return;
            } else if (newRide.status === 'CANCELLED') {
              Alert.alert('Ride Cancelled', 'Your ride request was cancelled.');
              setActiveRide(null);
              return;
            }
            setActiveRide(newRide);
          }
        } catch (err) {
          console.error('Error polling ride status', err);
        }
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [activeRide?._id, activeRide?.status]);

  const requestLocationPermission = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'App needs access to your location to book rides.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          getCurrentLocation();
        } else {
          Alert.alert('Permission Denied', 'Location permission is required.');
        }
      } else {
        getCurrentLocation();
      }
    } catch (err) {
      console.warn(err);
    }
  };

  const getCurrentLocation = () => {
    Geolocation.getCurrentPosition(
      position => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          latitudeDelta: 0.015,
          longitudeDelta: 0.0121,
        });
        setPickup('Current Location');
      },
      error => {
        Alert.alert('Error', 'Failed to get current location');
        console.log(error);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    );
  };

  const handleFetchEstimates = async () => {
    if (!pickup || !drop) {
      Alert.alert('Error', 'Please enter both pickup and dropoff locations');
      return;
    }
    setLoadingEstimates(true);
    setShowRoute(true);
    // The actual fare API call is now handled in the MapViewDirections onReady callback
    // so we can use the real distance and duration of the shortest route.
  };

  const handleBookRide = async () => {
    if (!pickup || !drop || !selectedVehicle) {
      Alert.alert('Error', 'Please enter details and select a vehicle');
      return;
    }

    // For a real app, use Google Geocoding API or Places Autocomplete to get coords.
    // Here we'll use a mock offset for dropoff if current location is available.
    // Real coords from route info or fallback to current location
    const pickupCoords =
      routeCoords.length > 0
        ? [routeCoords[0].longitude, routeCoords[0].latitude]
        : location
        ? [location.longitude, location.latitude]
        : [77.209, 28.6139];
    const dropoffCoords =
      routeCoords.length > 0
        ? [
            routeCoords[routeCoords.length - 1].longitude,
            routeCoords[routeCoords.length - 1].latitude,
          ]
        : [pickupCoords[0] + 0.01, pickupCoords[1] + 0.01];

    const distance = routeInfo ? routeInfo.distance : 5.2;
    const duration = routeInfo ? routeInfo.duration : 15;

    setLoadingRide(true);
    try {
      const pickupData = { address: pickup, coordinates: pickupCoords };
      const dropoffData = { address: drop, coordinates: dropoffCoords };

      const res = await rideService.requestRide(
        pickupData,
        dropoffData,
        selectedVehicle,
        distance,
        duration,
      );
      setActiveRide(res.data); // Set active ride to start polling
      setEstimates(null); // hide estimates
    } catch (error: any) {
      Alert.alert(
        'Booking Failed',
        error.response?.data?.message || 'Something went wrong',
      );
    } finally {
      setLoadingRide(false);
    }
  };

  const mapCustomStyle = [
    {
      elementType: 'geometry',
      stylers: [{ color: '#f5f5f5' }],
    },
    {
      elementType: 'labels.icon',
      stylers: [{ visibility: 'off' }],
    },
    {
      elementType: 'labels.text.fill',
      stylers: [{ color: '#616161' }],
    },
    {
      elementType: 'labels.text.stroke',
      stylers: [{ color: '#f5f5f5' }],
    },
    {
      featureType: 'administrative.land_parcel',
      elementType: 'labels.text.fill',
      stylers: [{ color: '#bdbdbd' }],
    },
    {
      featureType: 'poi',
      elementType: 'geometry',
      stylers: [{ color: '#eeeeee' }],
    },
    {
      featureType: 'poi',
      elementType: 'labels.text.fill',
      stylers: [{ color: '#757575' }],
    },
    {
      featureType: 'road',
      elementType: 'geometry',
      stylers: [{ color: '#ffffff' }],
    },
    {
      featureType: 'road.arterial',
      elementType: 'labels.text.fill',
      stylers: [{ color: '#757575' }],
    },
    {
      featureType: 'road.highway',
      elementType: 'geometry',
      stylers: [{ color: '#dadada' }],
    },
    {
      featureType: 'road.highway',
      elementType: 'labels.text.fill',
      stylers: [{ color: '#616161' }],
    },
    {
      featureType: 'road.local',
      elementType: 'labels.text.fill',
      stylers: [{ color: '#9e9e9e' }],
    },
    {
      featureType: 'transit.line',
      elementType: 'geometry',
      stylers: [{ color: '#e5e5e5' }],
    },
    {
      featureType: 'transit.station',
      elementType: 'geometry',
      stylers: [{ color: '#eeeeee' }],
    },
    {
      featureType: 'water',
      elementType: 'geometry',
      stylers: [{ color: '#c9c9c9' }],
    },
    {
      featureType: 'water',
      elementType: 'labels.text.fill',
      stylers: [{ color: '#9e9e9e' }],
    },
  ];

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        customMapStyle={mapCustomStyle}
        region={
          location || {
            latitude: 28.6139,
            longitude: 77.209,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }
        }
        showsUserLocation={true}
        showsMyLocationButton={false} // We will use custom button if needed
      >
        {showRoute && pickup && drop && (
          <MapViewDirections
            origin={
              pickup === 'Current Location' && location
                ? { latitude: location.latitude, longitude: location.longitude }
                : pickup
            }
            destination={drop}
            apikey={GOOGLE_MAPS_API_KEY}
            strokeWidth={4}
            strokeColor="#111827"
            optimizeWaypoints={true}
            onReady={async result => {
              setRouteCoords(result.coordinates);
              setRouteInfo(result);
              mapRef.current?.fitToCoordinates(result.coordinates, {
                edgePadding: { right: 50, bottom: 400, left: 50, top: 100 },
              });

              if (loadingEstimates) {
                try {
                  const res = await rideService.getFareEstimates(
                    result.distance,
                    result.duration,
                  );
                  setEstimates(res.data);
                } catch (error: any) {
                  Alert.alert('Error', 'Failed to fetch fare estimates');
                } finally {
                  setLoadingEstimates(false);
                }
              }
            }}
            onError={errorMessage => {
              console.warn('MapViewDirections Error: ', errorMessage);
              if (loadingEstimates) {
                setLoadingEstimates(false);
                Alert.alert(
                  'Route Error',
                  'Could not find a route between these locations.',
                );
              }
            }}
          />
        )}

        {/* Pickup Marker */}
        {showRoute && routeCoords.length > 0 && (
          <Marker coordinate={routeCoords[0]}>
            <View style={styles.markerContainer}>
              <View style={styles.markerCore} />
            </View>
          </Marker>
        )}

        {/* Dropoff Marker */}
        {showRoute && routeCoords.length > 0 && (
          <Marker coordinate={routeCoords[routeCoords.length - 1]}>
            <View
              style={{
                backgroundColor: '#111827',
                padding: 6,
                borderRadius: 4,
                borderWidth: 2,
                borderColor: '#FFF',
              }}
            >
              <View style={{ width: 8, height: 8, backgroundColor: '#FFF' }} />
            </View>
          </Marker>
        )}

        {/* Default location marker if we haven't searched yet */}
        {!showRoute && location && (
          <Marker
            coordinate={{
              latitude: location.latitude,
              longitude: location.longitude,
            }}
          >
            <View style={styles.markerContainer}>
              <View style={styles.markerCore} />
            </View>
          </Marker>
        )}
      </MapView>

      <SafeAreaView style={styles.topActionsContainer}>
        <TouchableOpacity
          style={styles.profileButton}
          onPress={() => dispatch(logout())}
        >
          <Text style={styles.profileInitials}>OUT</Text>
        </TouchableOpacity>
      </SafeAreaView>

      <View style={styles.bottomSheet}>
        {activeRide ? (
          <View style={styles.trackingContainer}>
            {activeRide.status === 'PENDING' ? (
              <>
                <View style={styles.radarContainer}>
                  <ActivityIndicator size={60} color="#2563EB" />
                </View>
                <Text style={styles.trackingTitle}>Finding your driver...</Text>
                <Text style={styles.trackingSubtitle}>
                  Connecting to nearby drivers
                </Text>

                <View style={styles.statsContainer}>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>
                      {activeRide.driversNotifiedCount || 0}
                    </Text>
                    <Text style={styles.statLabel}>Notified</Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>
                      {activeRide.driversRejectedCount || 0}
                    </Text>
                    <Text style={styles.statLabel}>Rejected</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    if (pollInterval) clearInterval(pollInterval);
                    setActiveRide(null);
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel Request</Text>
                </TouchableOpacity>
              </>
            ) : activeRide.status === 'ACCEPTED' ? (
              <>
                <View style={styles.driverInfoContainer}>
                  <View style={styles.driverAvatar}>
                    <Text style={styles.driverAvatarText}>
                      {activeRide.driver?.name?.charAt(0) || 'D'}
                    </Text>
                  </View>
                  <View style={styles.driverDetails}>
                    <Text style={styles.driverName}>
                      {activeRide.driver?.name || 'Driver Assigned'}
                    </Text>
                    <Text style={styles.carInfo}>
                      White Toyota Sedan • AB1234
                    </Text>
                  </View>
                </View>

                <View style={styles.otpCard}>
                  <Text style={styles.otpLabel}>
                    Give this PIN to the driver
                  </Text>
                  <Text style={styles.otpText}>{activeRide.otp}</Text>
                </View>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={() => {
                    setActiveRide(null);
                    setPickup('Current Location');
                    setDrop('');
                    setEstimates(null);
                    setShowRoute(false);
                    setRouteCoords([]);
                    setRouteInfo(null);
                  }}
                >
                  <Text style={styles.primaryButtonText}>
                    Finish Ride (Demo)
                  </Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        ) : estimates ? (
          <View style={styles.estimatesContainer}>
            <Text style={styles.sheetTitle}>Choose a ride</Text>

            {['bike', 'auto', 'economy', 'premium'].map(type => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.vehicleCard,
                  selectedVehicle === type && styles.vehicleCardSelected,
                ]}
                onPress={() => setSelectedVehicle(type)}
              >
                <View style={styles.vehicleInfo}>
                  <Text style={styles.vehicleName}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </Text>
                  <Text style={styles.vehicleTime}>5 mins away</Text>
                </View>
                <Text style={styles.vehiclePrice}>₹{estimates[type]}</Text>
              </TouchableOpacity>
            ))}

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => {
                  setEstimates(null);
                  setShowRoute(false);
                  setRouteCoords([]);
                  setRouteInfo(null);
                }}
              >
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.primaryButton, styles.confirmBookButton]}
                onPress={handleBookRide}
                disabled={loadingRide}
              >
                {loadingRide ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    Confirm{' '}
                    {selectedVehicle.charAt(0).toUpperCase() +
                      selectedVehicle.slice(1)}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View>
            <Text style={styles.sheetTitle}>Where to?</Text>

            <View style={styles.inputsWrapper}>
              <View style={styles.timeline}>
                <View style={styles.dotPickup} />
                <View style={styles.line} />
                <View style={styles.dotDropoff} />
              </View>

              <View style={styles.inputsColumn}>
                <TextInput
                  style={[styles.input, styles.inputTop]}
                  placeholder="Current Location"
                  placeholderTextColor="#9CA3AF"
                  value={pickup}
                  onChangeText={setPickup}
                />
                <View style={styles.inputSeparator} />
                <TextInput
                  style={[styles.input, styles.inputBottom]}
                  placeholder="Enter destination"
                  placeholderTextColor="#9CA3AF"
                  value={drop}
                  onChangeText={setDrop}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.primaryButton,
                (!pickup || !drop) && styles.primaryButtonDisabled,
              ]}
              onPress={handleFetchEstimates}
              disabled={loadingEstimates || !pickup || !drop}
              activeOpacity={0.8}
            >
              {loadingEstimates ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.primaryButtonText}>Find Rides</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  map: { width, height: height },
  markerContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  markerCore: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#2563EB',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  topActionsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    zIndex: 10,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  profileInitials: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 20,
    paddingTop: 8,
  },
  searchContainer: {
    padding: 24,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  sheetTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 24,
  },
  inputsWrapper: {
    flexDirection: 'row',
    marginBottom: 24,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    padding: 16,
  },
  timeline: {
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    paddingVertical: 12,
  },
  dotPickup: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563EB',
  },
  line: {
    width: 1,
    flex: 1,
    backgroundColor: '#D1D5DB',
    marginVertical: 4,
  },
  dotDropoff: {
    width: 8,
    height: 8,
    backgroundColor: '#111827',
  },
  inputsColumn: {
    flex: 1,
  },
  input: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
    paddingVertical: 8,
  },
  inputTop: {
    // Top input specific styles if needed
  },
  inputBottom: {
    // Bottom input specific styles if needed
  },
  inputSeparator: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  primaryButton: {
    backgroundColor: '#111827',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonDisabled: {
    backgroundColor: '#9CA3AF',
    shadowOpacity: 0,
    elevation: 0,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  trackingContainer: {
    padding: 24,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    alignItems: 'center',
  },
  radarContainer: {
    marginVertical: 20,
  },
  trackingTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
  },
  trackingSubtitle: { fontSize: 15, color: '#6B7280', marginBottom: 24 },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    width: '100%',
    marginBottom: 24,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  divider: {
    width: 1,
    height: 30,
    backgroundColor: '#E5E7EB',
  },
  cancelButton: {
    backgroundColor: '#FEE2E2',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    width: '100%',
  },
  cancelButtonText: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '700',
  },
  driverInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 24,
  },
  driverAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E0E7FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  driverAvatarText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#4F46E5',
  },
  driverDetails: {
    flex: 1,
  },
  driverName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  carInfo: {
    fontSize: 14,
    color: '#6B7280',
  },
  otpCard: {
    backgroundColor: '#F3F4F6',
    padding: 20,
    borderRadius: 16,
    width: '100%',
    alignItems: 'center',
    marginBottom: 24,
  },
  otpLabel: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 8,
  },
  otpText: {
    fontSize: 36,
    fontWeight: '800',
    color: '#2563EB',
    letterSpacing: 8,
  },
  estimatesContainer: {
    paddingTop: 10,
  },
  vehicleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: 16,
    marginBottom: 12,
    backgroundColor: '#F9FAFB',
  },
  vehicleCardSelected: {
    borderColor: '#111827',
    backgroundColor: '#F3F4F6',
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  vehicleTime: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  vehiclePrice: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: 16,
  },
  backButton: {
    padding: 18,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    color: '#4B5563',
    fontWeight: '700',
    fontSize: 16,
  },
  confirmBookButton: {
    flex: 1,
  },
});

export default HomeScreen;

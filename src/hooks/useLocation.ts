import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

export type Coordinates = {
  latitude: number;
  longitude: number;
};

/** Current position. Callers show `errorMsg` in their own UI. */
export default function useLocation() {
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setErrorMsg('Location permission was denied. Turn it on in Settings to use your current position.');
          return;
        }
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        setLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      } catch (err) {
        setErrorMsg('Could not get your current location.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return { location, loading, errorMsg };
}

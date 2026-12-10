import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { DiscoverScreen } from '../screens/main/DiscoverScreen';
import { LikesScreen } from '../screens/main/LikesScreen';
import { MatchesScreen } from '../screens/main/MatchesScreen';
import { ProfileScreen } from '../screens/main/ProfileScreen';
import { useTheme } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import { useUnread } from '../context/UnreadContext';
import type { MainTabParamList } from '../types';

const Tab = createBottomTabNavigator<MainTabParamList>();

const tabIcon = {
  Discover: 'compass',
  Likes: 'heart',
  Matches: 'message-circle',
  Profile: 'user'
} as const;

export function MainTabNavigator() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { total: unreadTotal } = useUnread();
  // Sit the tab bar above the Android gesture/nav bar (and iPhone home bar).
  const bottomPad = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 0,
          height: 60 + bottomPad,
          paddingTop: 8,
          paddingBottom: bottomPad
        },
        tabBarLabelStyle: { fontFamily: fonts.sansSemiBold, fontSize: 10.5, letterSpacing: 0.3 },
        tabBarBadgeStyle: { backgroundColor: colors.primary, fontFamily: fonts.sansBold, fontSize: 10 },
        // Thin line icon; the active tab gets a small claret thread under it.
        tabBarIcon: ({ color, focused }) => (
          <View style={{ alignItems: 'center' }}>
            <Feather name={tabIcon[route.name]} size={21} color={color} />
            <View
              style={{
                marginTop: 4,
                width: 14,
                height: 2,
                borderRadius: 1,
                backgroundColor: focused ? colors.primary : 'transparent'
              }}
            />
          </View>
        )
      })}
    >
      <Tab.Screen name="Discover" component={DiscoverScreen} />
      <Tab.Screen name="Likes" component={LikesScreen} />
      <Tab.Screen
        name="Matches"
        component={MatchesScreen}
        options={{ tabBarBadge: unreadTotal > 0 ? (unreadTotal > 99 ? '99+' : unreadTotal) : undefined }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

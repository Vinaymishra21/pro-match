import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { DarkBackground } from '../../components/DarkBackground';
import { ScreenHeader } from '../../components/ScreenHeader';
import { GUIDES } from '../../constants/guides';
import { useTopInset } from '../../hooks/useTopInset';
import { ThemedStatusBar, useTheme, useThemedStyles } from '../../theme/ThemeProvider';
import type { ThemeColors } from '../../theme/themes';
import { spacing } from '../../theme/spacing';
import { fonts } from '../../theme/typography';
import type { RootStackParamList } from '../../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Guide'>;

// The Wovnn Guide. With `articleId` it reads one article; otherwise it lists a
// shelf (`topic`: profile tips or safety).
export function GuideScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const topPad = useTopInset();
  const topic = route.params?.topic ?? 'profile';
  const article = GUIDES.find((g) => g.id === route.params?.articleId);
  const shelf = GUIDES.filter((g) => g.topic === topic);

  return (
    <DarkBackground>
      <ThemedStatusBar />
      <ScrollView
        contentContainerStyle={{ paddingTop: topPad + spacing.md, paddingBottom: insets.bottom + spacing.xxl, paddingHorizontal: spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={article ? article.kicker : topic === 'safety' ? 'Safety guides' : 'The Wovnn Guide'}
          onBack={() => navigation.goBack()}
        />

        {article ? (
          <View style={styles.article}>
            <View style={styles.medal}>
              <Feather name={article.icon} size={22} color={colors.text} />
            </View>
            <Text style={styles.articleTitle}>{article.title}</Text>
            <Text style={styles.articleSummary}>{article.summary}</Text>
            <View style={styles.rule} />
            {article.points.map((p, i) => (
              <View key={p.title} style={styles.point}>
                <Text style={styles.pointNum}>{String(i + 1).padStart(2, '0')}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pointTitle}>{p.title}</Text>
                  <Text style={styles.pointBody}>{p.body}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <>
            <Text style={styles.lead}>
              {topic === 'safety'
                ? 'Date with confidence. Short reads on scams, meeting up and staying in control.'
                : 'Small, honest changes that get you seen by the right people — and turn a match into a date.'}
            </Text>
            {shelf.map((g) => (
              <Pressable
                key={g.id}
                onPress={() => navigation.push('Guide', { topic, articleId: g.id })}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
                accessibilityRole="button"
                accessibilityLabel={g.title}
              >
                <View style={styles.cardIcon}>
                  <Feather name={g.icon} size={18} color={colors.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kicker}>{g.kicker.toUpperCase()}</Text>
                  <Text style={styles.cardTitle}>{g.title}</Text>
                  <Text style={styles.cardSummary}>{g.summary}</Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.textFaint} />
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>
    </DarkBackground>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    lead: { fontFamily: fonts.sans, color: c.textMuted, fontSize: 15, lineHeight: 23, marginTop: spacing.lg, marginBottom: spacing.lg },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: c.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      padding: spacing.md,
      marginBottom: spacing.sm
    },
    cardIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center'
    },
    kicker: { fontFamily: fonts.sansBold, fontSize: 10, letterSpacing: 1.4, color: c.gold },
    cardTitle: { fontFamily: fonts.display, fontSize: 17, color: c.text, marginTop: 2 },
    cardSummary: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, color: c.textMuted, marginTop: 2 },
    article: { marginTop: spacing.xl },
    medal: {
      width: 52,
      height: 52,
      borderRadius: 26,
      borderWidth: 1,
      borderColor: c.champagneLine,
      backgroundColor: c.card,
      alignItems: 'center',
      justifyContent: 'center'
    },
    articleTitle: { fontFamily: fonts.displayBold, fontSize: 30, lineHeight: 36, letterSpacing: -0.5, color: c.text, marginTop: spacing.lg },
    articleSummary: { fontFamily: fonts.displayItalic, fontSize: 17, lineHeight: 25, color: c.textDim, marginTop: spacing.sm },
    rule: { height: 1, backgroundColor: c.champagneLine, marginVertical: spacing.xl, width: 48 },
    point: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
    pointNum: { fontFamily: fonts.display, fontSize: 15, color: c.gold, width: 24, marginTop: 1 },
    pointTitle: { fontFamily: fonts.sansBold, fontSize: 15.5, color: c.text },
    pointBody: { fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 22, color: c.textDim, marginTop: 4 }
  });

import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { PublicUser } from '@shared/day'
import { api, ApiError } from '../api'
import { usePrefs } from '../prefs'
import { storage } from '../storage'
import { Field, Primary, Tap, Text } from '../ui'
import { Brand } from './Brand'
import { SettingsMenu } from './Settings'

const LAST_USER_KEY = 'accpal.user'

type Problem = 'wrongPassword' | 'tooManyAttempts' | 'noConnection'

/** Pick who you are and enter the password. */
export function Login({ onSignedIn }: { onSignedIn: () => void }) {
  const { t, theme } = usePrefs()
  const insets = useSafeAreaInsets()
  const [users, setUsers] = useState<PublicUser[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<Problem | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    storage.get(LAST_USER_KEY).then(setUserId)
    api.users().then(setUsers, () => setError('noConnection'))
  }, [])

  async function submit() {
    if (!userId || !password) return
    setBusy(true)
    setError(null)
    try {
      await api.login(userId, password)
      storage.set(LAST_USER_KEY, userId)
      onSignedIn()
    } catch (cause) {
      const status = cause instanceof ApiError ? cause.status : 0
      setError(status === 401 ? 'wrongPassword' : status === 429 ? 'tooManyAttempts' : 'noConnection')
      setBusy(false)
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <View style={{ position: 'absolute', top: insets.top + 8, right: 12, zIndex: 2 }}>
        <SettingsMenu />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 24,
          paddingTop: insets.top + 72,
          paddingBottom: insets.bottom + 24,
        }}
      >
        <View style={{ width: '100%', maxWidth: 320, gap: 12 }}>
          <View style={{ marginBottom: 20 }}>
            <Brand size={52} />
          </View>
          <View accessibilityLabel={t.whoAreYou} style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            {users.map((user) => {
              const picked = user.id === userId
              return (
                <Tap
                  key={user.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: picked }}
                  onPress={() => {
                    setUserId(user.id)
                    setError(null)
                  }}
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: 10,
                    paddingTop: 18,
                    paddingBottom: 14,
                    paddingHorizontal: 8,
                    borderRadius: 22,
                    backgroundColor: picked ? theme.surface : 'transparent',
                  }}
                >
                  <View
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 28,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: picked ? theme.accent : theme.sunken,
                    }}
                  >
                    <Text size={20} weight={600} tone={picked ? 'ink' : 'text'}>
                      {user.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text weight={500} tone={picked ? 'text' : 'muted'}>
                    {user.name}
                  </Text>
                </Tap>
              )
            })}
          </View>
          <Field
            raised
            secureTextEntry
            autoComplete="current-password"
            accessibilityLabel={t.password}
            placeholder={t.password}
            style={{ textAlign: 'center' }}
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={submit}
          />
          <Primary label={t.signIn} disabled={busy || !userId || !password} onPress={submit} />
          {error && (
            <Text tone="error" align="center">
              {t[error]}
            </Text>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

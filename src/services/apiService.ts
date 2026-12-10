import { File } from 'expo-file-system';
import { apiRequest } from './apiClient';
import type {
  ActiveProfessionsResponse,
  VouchesResponse,
  AuthPayload,
  AuthResponse,
  BillingCatalog,
  BoostActivateResponse,
  BoostStatusResponse,
  CreateOrderResponse,
  DiscoverAccessResponse,
  DiscoverProfile,
  DiscoverResponse,
  GrantResponse,
  IncomingLikesResponse,
  MatchesResponse,
  MessageRecord,
  MessagesResponse,
  OtpRequestResponse,
  OtpVerifyResponse,
  ProfileForm,
  ReferralInfo,
  RevealResponse,
  SafetySettings,
  SwipeAction,
  SwipeResponse,
  User
} from '../types';

export function register(payload: AuthPayload, referralCode?: string) {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ ...payload, referralCode })
  });
}

export function login(payload: AuthPayload) {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function requestOtp(phone: string) {
  return apiRequest<OtpRequestResponse>('/auth/otp/request', {
    method: 'POST',
    body: JSON.stringify({ phone })
  });
}

export function forgotPassword(email: string) {
  return apiRequest<{ sent: boolean; devCode?: string }>('/auth/password/forgot', {
    method: 'POST',
    body: JSON.stringify({ email })
  });
}

export function resetPassword(email: string, code: string, newPassword: string) {
  return apiRequest<AuthResponse>('/auth/password/reset', {
    method: 'POST',
    body: JSON.stringify({ email, code, newPassword })
  });
}

export function verifyEmail(code: string, token: string) {
  return apiRequest<{ user: User }>('/auth/email/verify', { method: 'POST', body: JSON.stringify({ code }) }, token);
}

export function resendEmailVerification(token: string) {
  return apiRequest<{ sent: boolean; devCode?: string; alreadyVerified?: boolean }>(
    '/auth/email/resend',
    { method: 'POST' },
    token
  );
}

export function verifyOtp(phone: string, code: string, referralCode?: string) {
  return apiRequest<OtpVerifyResponse>('/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, code, referralCode })
  });
}

export function googleSignIn(idToken: string, referralCode?: string) {
  return apiRequest<OtpVerifyResponse>('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken, referralCode })
  });
}

export function getMe(token: string) {
  return apiRequest<{ user: User }>('/users/me', { method: 'GET' }, token);
}

export function getReferral(token: string) {
  return apiRequest<ReferralInfo>('/users/referral', { method: 'GET' }, token);
}

export function updateSafety(payload: SafetySettings, token: string) {
  return apiRequest<{ safety: SafetySettings }>(
    '/users/safety',
    { method: 'PATCH', body: JSON.stringify(payload) },
    token
  );
}

// Uploads a local image (file:// URI from the picker) as multipart/form-data
// and returns the hosted URL to persist on the profile.
export async function uploadPhoto(localUri: string, token: string): Promise<{ url: string }> {
  const form = new FormData();
  const name = localUri.split('/').pop() || `photo-${Date.now()}.jpg`;
  const extMatch = /\.(\w+)$/.exec(name);
  const ext = (extMatch?.[1] || 'jpg').toLowerCase();
  const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

  // SDK 58's global fetch (expo/fetch) rejects RN-style {uri,name,type} parts;
  // it needs bytes(). Explicit type keeps the backend mimetype allow-list happy.
  const file = new File(localUri);
  form.append('photo', { name, type, bytes: () => file.bytes() } as unknown as Blob);

  return apiRequest<{ url: string }>(
    '/uploads/photo',
    { method: 'POST', body: form },
    token
  );
}

export function registerPushToken(pushToken: string, token: string) {
  return apiRequest<{ ok: boolean }>(
    '/users/push-token',
    {
      method: 'PATCH',
      body: JSON.stringify({ pushToken })
    },
    token
  );
}

export function updateProfession(profession: string, token: string, jobTitle?: string) {
  return apiRequest<{ user: User }>(
    '/users/profession',
    {
      method: 'PATCH',
      body: JSON.stringify({ profession, ...(jobTitle !== undefined ? { jobTitle } : {}) })
    },
    token
  );
}

// Submits a profession-verification REQUEST with evidence for admin review (no
// longer an instant self-serve verify). At least one of linkedinUrl / documentUrl
// is required by the backend. Returns the user + the request status.
export function requestProfessionVerification(
  token: string,
  evidence: { linkedinUrl?: string; documentUrl?: string; selfieUrl?: string; note?: string }
) {
  return apiRequest<{ user: User; status: 'pending' | 'verified' }>(
    '/users/verify-profession',
    { method: 'POST', body: JSON.stringify(evidence) },
    token
  );
}

export function deactivateAccount(token: string) {
  return apiRequest<{ ok: boolean }>('/users/deactivate', { method: 'POST' }, token);
}

export function deleteAccount(token: string) {
  return apiRequest<{ ok: boolean }>('/users/me', { method: 'DELETE' }, token);
}

// --- Safety ---------------------------------------------------------------

export function blockUser(userId: string, token: string) {
  return apiRequest<{ ok: boolean }>(
    '/safety/block',
    { method: 'POST', body: JSON.stringify({ userId }) },
    token
  );
}

export function unblockUser(userId: string, token: string) {
  return apiRequest<{ ok: boolean }>(
    '/safety/unblock',
    { method: 'POST', body: JSON.stringify({ userId }) },
    token
  );
}

export function getBlockedUsers(token: string) {
  return apiRequest<{ blocked: { id: string; name: string; profession: string; photo: string }[] }>(
    '/safety/blocked',
    { method: 'GET' },
    token
  );
}

export function unmatch(matchId: string, token: string) {
  return apiRequest<{ ok: boolean }>(
    '/safety/unmatch',
    { method: 'POST', body: JSON.stringify({ matchId }) },
    token
  );
}

export function getReportReasons(token: string) {
  return apiRequest<{ reasons: string[] }>('/safety/report-reasons', { method: 'GET' }, token);
}

export function reportUser(
  payload: { userId: string; reason: string; note?: string; alsoBlock?: boolean },
  token: string
) {
  return apiRequest<{ ok: boolean; blocked: boolean }>(
    '/safety/report',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

export function updateProfile(payload: Partial<ProfileForm>, token: string) {
  return apiRequest<{ user: User }>(
    '/users/me',
    {
      method: 'PATCH',
      body: JSON.stringify(payload)
    },
    token
  );
}

export type DiscoverFilters = {
  minAge?: number;
  maxAge?: number;
  minHeightCm?: number;
  maxHeightCm?: number;
  maxDistanceKm?: number;
  genders?: string[];
  lookingFor?: string[];
  religions?: string[];
  languages?: string[];
  verifiedOnly?: boolean;
};

export function getDiscoverProfiles(token: string, profession?: string, filters?: DiscoverFilters) {
  const params = new URLSearchParams();
  if (profession) params.set('profession', profession);
  if (filters?.minAge) params.set('minAge', String(filters.minAge));
  if (filters?.maxAge) params.set('maxAge', String(filters.maxAge));
  if (filters?.minHeightCm) params.set('minHeightCm', String(filters.minHeightCm));
  if (filters?.maxHeightCm) params.set('maxHeightCm', String(filters.maxHeightCm));
  if (filters?.maxDistanceKm) params.set('maxDistanceKm', String(filters.maxDistanceKm));
  if (filters?.genders?.length) params.set('genders', filters.genders.join(','));
  if (filters?.lookingFor?.length) params.set('lookingFor', filters.lookingFor.join(','));
  if (filters?.religions?.length) params.set('religions', filters.religions.join(','));
  if (filters?.languages?.length) params.set('languages', filters.languages.join(','));
  if (filters?.verifiedOnly) params.set('verifiedOnly', 'true');
  const qs = params.toString();
  return apiRequest<DiscoverResponse>(`/discover${qs ? `?${qs}` : ''}`, { method: 'GET' }, token);
}

export function getDiscoverAccess(token: string) {
  return apiRequest<DiscoverAccessResponse>('/discover/access', { method: 'GET' }, token);
}

// Professions that currently have browsable accounts, most active first.
export function getActiveProfessions(token: string) {
  return apiRequest<ActiveProfessionsResponse>('/discover/professions', { method: 'GET' }, token);
}

export function getIncomingLikes(token: string) {
  return apiRequest<IncomingLikesResponse>('/likes/incoming', { method: 'GET' }, token);
}

export function revealLiker(likerId: string, token: string) {
  return apiRequest<RevealResponse>(
    '/likes/reveal',
    { method: 'POST', body: JSON.stringify({ likerId }) },
    token
  );
}

export function getBillingCatalog(token: string) {
  return apiRequest<BillingCatalog>('/billing/catalog', { method: 'GET' }, token);
}

export interface PromoValidation {
  valid: boolean;
  message?: string;
  code?: string;
  kind?: 'percent' | 'flat';
  value?: number;
  originalInr?: number;
  discountInr?: number;
  finalInr?: number;
}

export function validatePromo(
  payload: { code: string; type: 'pro' | 'credits'; planId?: string; packId?: string },
  token: string
) {
  return apiRequest<PromoValidation>(
    '/billing/promo/validate',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

// Test-only entitlement grant (works while backend BILLING_DEV_MODE=true).
export function devGrant(
  payload: { type: 'pro' | 'credits'; packId?: string; planId?: string; promoCode?: string },
  token: string
) {
  return apiRequest<GrantResponse>(
    '/billing/dev/grant',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

export function createOrder(
  payload: { type: 'pro' | 'credits'; packId?: string },
  token: string
) {
  return apiRequest<CreateOrderResponse>(
    '/billing/create-order',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

export function verifyPayment(
  payload: {
    type: 'pro' | 'credits';
    packId?: string;
    orderId: string;
    paymentId: string;
    signature: string;
  },
  token: string
) {
  return apiRequest<GrantResponse>(
    '/billing/verify',
    { method: 'POST', body: JSON.stringify(payload) },
    token
  );
}

export function swipeProfile(
  payload: { toUserId: string; action: SwipeAction; superLike?: boolean },
  token: string
) {
  return apiRequest<SwipeResponse>(
    '/swipes',
    {
      method: 'POST',
      body: JSON.stringify(payload)
    },
    token
  );
}

export function getBoostStatus(token: string) {
  return apiRequest<BoostStatusResponse>('/boost/status', { method: 'GET' }, token);
}

export function activateBoost(token: string) {
  return apiRequest<BoostActivateResponse>('/boost/activate', { method: 'POST' }, token);
}

export function undoSwipe(token: string) {
  return apiRequest<{ ok: boolean; profile: DiscoverProfile | null }>(
    '/swipes/undo',
    { method: 'POST' },
    token
  );
}

export function getMatches(token: string) {
  return apiRequest<MatchesResponse>('/swipes/matches', { method: 'GET' }, token);
}

export function getMessages(matchId: string, token: string, before?: string) {
  const qs = before ? `?before=${encodeURIComponent(before)}` : '';
  return apiRequest<MessagesResponse>(`/messages/${matchId}${qs}`, { method: 'GET' }, token);
}

export function getUnreadTotal(token: string) {
  return apiRequest<{ total: number }>('/swipes/matches/unread', { method: 'GET' }, token);
}

export function markMessagesRead(matchId: string, token: string) {
  return apiRequest<{ readCount: number }>(`/messages/${matchId}/read`, { method: 'POST' }, token);
}

export function sendMessage(matchId: string, text: string, token: string) {
  return apiRequest<{ message: MessageRecord }>(
    `/messages/${matchId}`,
    {
      method: 'POST',
      body: JSON.stringify({ text })
    },
    token
  );
}

export function getMyVouches(token: string) {
  return apiRequest<VouchesResponse>('/vouches/me', { method: 'GET' }, token);
}

export function reviewVouch(id: string, status: 'approved' | 'hidden', token: string) {
  return apiRequest<{ ok: boolean; shown: number }>(
    `/vouches/${id}`,
    { method: 'PATCH', body: JSON.stringify({ status }) },
    token
  );
}

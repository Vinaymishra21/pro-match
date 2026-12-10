// The Wovnn Guide — short, original, practical reads. Two shelves:
//   profile → getting seen and turning a match into a date
//   safety  → scams, meeting up, consent, reporting, your data
// Keep each article skimmable: a one-line summary, then 3–5 tight points.
import type { FeatherName } from '../components/GradientButton';

export type GuideTopic = 'profile' | 'safety';

export type GuideArticle = {
  id: string;
  topic: GuideTopic;
  icon: FeatherName;
  kicker: string;
  title: string;
  summary: string;
  points: { title: string; body: string }[];
};

export const GUIDES: GuideArticle[] = [
  // ——— profile ———————————————————————————————————————————————————————
  {
    id: 'photos',
    topic: 'profile',
    icon: 'camera',
    kicker: 'Photos',
    title: 'Photos that feel like you',
    summary: 'Six honest photos beat one perfect one.',
    points: [
      { title: 'Lead with your face', body: 'First photo: just you, in daylight, no sunglasses. People decide in about a second.' },
      { title: 'Show a life, not a pose', body: 'One photo doing something you love — at work, on a trail, in your kitchen. It gives people something to ask about.' },
      { title: 'One full-length shot', body: 'It builds trust. Profiles with a full-length photo get noticeably more replies.' },
      { title: 'Skip the group puzzle', body: 'If you add a group photo, make sure it is obvious which one is you — and never make it your first.' }
    ]
  },
  {
    id: 'profession',
    topic: 'profile',
    icon: 'briefcase',
    kicker: 'Your world',
    title: 'Tell your profession well',
    summary: 'On Wovnn your work is a story, not a job title.',
    points: [
      { title: 'Answer “why this work”', body: 'The moment that pulled you in says more than your designation. A nurse who stayed for the night shifts, an engineer who still loves the first build.' },
      { title: 'Translate the jargon', body: 'Write it so someone in a different world gets it. “I keep hospital systems from going down at 3 a.m.” beats “SRE, infra”.' },
      { title: 'Be honest about the hours', body: 'Shift work, travel, exam season — say it. The right person will plan around it instead of being surprised by it.' },
      { title: 'Get verified', body: 'A verified profession badge is the fastest trust signal on Wovnn. It takes a minute from your profile.' }
    ]
  },
  {
    id: 'prompts',
    topic: 'profile',
    icon: 'message-square',
    kicker: 'Prompts',
    title: 'Prompts that start conversations',
    summary: 'Give people an easy first line to send you.',
    points: [
      { title: 'Specific beats clever', body: '“The best dosa in Indiranagar, and I will defend it” starts more chats than a quote everyone has seen.' },
      { title: 'Leave a door open', body: 'End with something to react to — a hot take, a choice, a small challenge.' },
      { title: 'Three is the sweet spot', body: 'Enough to show range, few enough that every one is good.' }
    ]
  },
  {
    id: 'openers',
    topic: 'profile',
    icon: 'send',
    kicker: 'First message',
    title: 'Openers that get replies',
    summary: 'Reference something they wrote. Ask one real question.',
    points: [
      { title: 'Be the second line, not the first', body: 'React to their prompt or photo, then ask. “You defend that dosa place — what is the one dish I order?”' },
      { title: 'Skip the “hey”', body: 'A bare greeting puts all the work on them. Give them something to answer.' },
      { title: 'Match their pace', body: 'Busy professions reply in bursts. A slow reply is usually a long shift, not a lost interest.' }
    ]
  },
  {
    id: 'first-date',
    topic: 'profile',
    icon: 'coffee',
    kicker: 'Meeting up',
    title: 'From chat to a first date',
    summary: 'Suggest a plan within a few good days of chatting.',
    points: [
      { title: 'Propose something small', body: 'Coffee or a walk, 45 minutes, somewhere you both know. Low stakes makes it easy to say yes.' },
      { title: 'Offer two options', body: '“Thursday evening or Saturday morning?” is easier to answer than “when are you free?”' },
      { title: 'Plan around their world', body: 'A doctor post-shift or a teacher in exam week — suggest a time that respects it. It is noticed.' }
    ]
  },

  // ——— safety ————————————————————————————————————————————————————————
  {
    id: 'scams',
    topic: 'safety',
    icon: 'alert-triangle',
    kicker: 'Personal safety',
    title: 'Spot a scam early',
    summary: 'Anyone who asks for money is not your match.',
    points: [
      { title: 'Money, in any form', body: 'UPI requests, gift cards, “help with a fee”, crypto or trading tips — stop the conversation and report.' },
      { title: 'Rushing you off Wovnn', body: 'Pushing to WhatsApp or Telegram in the first few messages is a classic step. Keep chatting here until you trust them.' },
      { title: 'Too polished, never on video', body: 'Model-perfect photos, an overseas job and endless excuses not to video call are a pattern.' },
      { title: 'Report it', body: 'Reports are reviewed by a person. Repeat offenders are removed and their identity is blocked from coming back.' }
    ]
  },
  {
    id: 'meeting',
    topic: 'safety',
    icon: 'map-pin',
    kicker: 'Personal safety',
    title: 'Meeting someone safely',
    summary: 'Public place, your own way home, someone who knows.',
    points: [
      { title: 'Video call first', body: 'A two-minute call confirms they are who their photos say.' },
      { title: 'Choose the place yourself', body: 'Busy, public, somewhere you know. Avoid being picked up from home on a first date.' },
      { title: 'Tell a friend', body: 'Share who you are meeting, where, and when you will check in.' },
      { title: 'Leave whenever you want', body: 'You owe no one a full evening. Keep your own ride option open.' }
    ]
  },
  {
    id: 'consent',
    topic: 'safety',
    icon: 'shield',
    kicker: 'Community',
    title: 'Consent, online and in person',
    summary: 'Ask, listen, and take no for an answer the first time.',
    points: [
      { title: 'Ask before sending', body: 'Personal photos, calls, a change of plans — ask first. An enthusiastic yes is the only yes.' },
      { title: 'It can change', body: 'Agreeing to a date is not agreeing to anything else. Anyone can change their mind at any point.' },
      { title: 'Silence is not a yes', body: 'If someone stops replying, let it be. Repeated messages after no response can be reported.' }
    ]
  },
  {
    id: 'report',
    topic: 'safety',
    icon: 'flag',
    kicker: 'Using Wovnn',
    title: 'How to block and report',
    summary: 'Two taps, and they can no longer see or reach you.',
    points: [
      { title: 'From a chat', body: 'Open the chat, tap the menu at the top, then choose Report or Block.' },
      { title: 'From your matches', body: 'Long-press any match to block, report or unmatch.' },
      { title: 'What happens next', body: 'They are not told who reported them. A moderator reviews every report, usually within a day.' }
    ]
  },
  {
    id: 'data',
    topic: 'safety',
    icon: 'lock',
    kicker: 'Account & privacy',
    title: 'Pause or delete your account',
    summary: 'Take a break, or leave for good — your call.',
    points: [
      { title: 'Deactivate to pause', body: 'Settings → Deactivate hides your profile. Log back in any time to return.' },
      { title: 'Delete permanently', body: 'Settings → Delete account removes your profile, photos and chats. This cannot be undone.' },
      { title: 'Control who messages you', body: 'Safety Center lets you limit messages to verified profiles and choose who can message first.' }
    ]
  }
];

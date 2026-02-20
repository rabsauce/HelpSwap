'use client'

import { create } from 'zustand'

interface RecordingState {
  audioEnabled: boolean
  videoEnabled: boolean
  setAudioEnabled: (v: boolean) => void
  setVideoEnabled: (v: boolean) => void
  setFromSession: (audio: boolean, video: boolean) => void
  reset: () => void
}

export const useRecordingStore = create<RecordingState>((set) => ({
  audioEnabled: false,
  videoEnabled: false,

  setAudioEnabled: (audioEnabled) => set({ audioEnabled }),
  setVideoEnabled: (videoEnabled) => set({ videoEnabled }),
  setFromSession: (audio, video) => set({ audioEnabled: audio, videoEnabled: video }),
  reset: () => set({ audioEnabled: false, videoEnabled: false }),
}))

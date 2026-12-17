window.__ModuleLoader__.load({
  id: 'dsh-plugin-voice-chat',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'voice-chat'
    const OPTIONS_KEY = 'dsh.voice-chat.options.v1'
    const DEFAULT_OPTIONS = { autoSend: true, autoRead: true, handsFree: true, fastChat: true, bargeSensitive: true }
    const DEFAULT_MAX_DURATION = 120
    const CATALOG_TIMEOUT_MS = 3000
    const VAD_CALIBRATION_MS = 250
    const VAD_CALIBRATION_MIN_FRAMES = 4
    const VAD_CALIBRATION_FLOOR_CAP = 0.08
    const VAD_CALIBRATION_TIMEOUT_MS = 2500
    const VAD_MAX_UTTERANCE_SECONDS = 30
    const VAD_CONTEXT_RESUME_TIMEOUT_MS = 1500
    const VAD_ONSET_MS = 90
    const VAD_ENDPOINT_SILENCE_MS = 800
    const VAD_MIN_SPEECH_MS = 180
    const VAD_PRE_ROLL_MS = 350
    const VAD_TAIL_MS = 200
    const VAD_START_MIN_RMS = 0.03
    const VAD_START_NOISE_FACTOR = 2.0
    const VAD_START_NOISE_MARGIN = 0.01
    const VAD_NOISE_ALPHA_UP = 0.02
    const VAD_NOISE_ALPHA_DOWN = 0.15
    const VAD_MAX_EMPTY_TURNS = 3
    const VAD_PROCESSOR_BUFFER_SIZE = 2048
    const VAD_BARGE_IN_MIN_RMS = 0.06
    const VAD_BARGE_IN_NOISE_FACTOR = 2.0
    const VAD_BARGE_IN_NOISE_MARGIN = 0.02
    const VAD_BARGE_IN_ONSET_MS = 220
    const VAD_BARGE_IN_SENSITIVE_ONSET_MS = 180
    const FAST_CHAT_RESTORE_RETRY_MS = 2000
    const FAST_CHAT_TIMEOUT_MS = 4000
    const RECORDING_ERROR_KEYS = {
      unavailable: 'error.micUnavailable',
      permission: 'error.micPermission',
      deviceMissing: 'error.micDeviceMissing',
      empty: 'error.micEmpty',
      cancelled: 'error.micCancelled',
      interrupted: 'error.micInterrupted',
      recordingFailed: 'error.recordFailed',
      context: 'error.audioUnavailable',
    }
    const TRANSCRIBE_ERROR_KEYS = {
      'sign-in-required': 'error.signIn',
      'quota-exceeded': 'error.quota',
      'service-unavailable': 'error.unavailable',
      timeout: 'error.timeout',
      'rate-limited': 'error.rateLimited',
      'service-error': 'error.serviceError',
      'api-key-invalid': 'error.apiKeyInvalid',
      'invalid-audio': 'error.invalidAudio',
      'text-rejected': 'error.textRejected',
    }

    const zh = {
      'call.start': '开始语音通话',
      'call.hangUp': '挂断',
      'call.region': '语音通话',
      'call.options': '语音选项',
      'state.ready': '已就绪',
      'state.preparing': '正在准备语音…',
      'state.listening': '正在聆听…',
      'state.hearing': '正在听你说…',
      'state.requesting': '正在请求麦克风…',
      'state.recording': '正在录音',
      'state.transcribing': '正在转写…',
      'state.thinking': '正在等待回复…',
      'state.speaking': '正在朗读…',
      'status.pending': '转写结果',
      'status.needsAttention': '聊天中需要你处理（审批或提问）',
      'action.talk': '说话',
      'action.listen': '开始聆听',
      'action.pauseListening': '暂停聆听',
      'action.discardUtterance': '丢弃这段',
      'action.stopTurn': '停止并转写',
      'action.stopSpeaking': '停止朗读',
      'action.stopWaiting': '打断回复',
      'action.insertTranscript': '插入转写',
      'action.discardTranscript': '丢弃',
      'option.autoSend': '自动发送',
      'option.autoRead': '朗读回复',
      'option.handsFree': '免手对话',
      'option.bargeSensitive': '灵敏打断',
      'option.fastChat': '快速回复',
      'hint.autoReadNeedsAutoSend': '“朗读回复”只作用于自动发送的语音轮次。',
      'hint.handsFree': '免手对话：自然说话，停顿后结束本轮；朗读或等待回复时可直接说话打断。',
      'hint.bargeIn': '直接说话即可打断朗读；外放若误触发，可关闭“灵敏打断”或点“停止朗读”。',
      'hint.bargeSensitive': '灵敏打断：用正常音量即可打断（更适合耳机或安静环境）；外放若误触发可关闭。',
      'hint.fastChat': '快速回复：本次通话使用可用最低思考强度，挂断后尝试恢复。',
      'hint.fastChatPaused': '快速回复已暂停：你在通话中更改了模型或思考强度。',
      'hint.fastChatUnavailable': '快速回复未能降低当前模型的思考强度，回复可能仍较慢。',
      'hint.interruptReply': '等待回复时可点“打断回复”取消当前回复。',
      'hint.interruptReplyVoice': '等待回复时可直接说话打断，或点“打断回复”取消当前回复。',
      'hint.waitForListening': '看到“正在聆听…”后再说话。',
      'hint.autoSendOff': '自动发送已关闭：转写会留在输入框供检查，聆听会暂停。',
      'hint.listeningPaused': '聆听已暂停，点击“开始聆听”继续。',
      'notice.inserted': '转写已插入。',
      'notice.review': '转写已插入供检查，未自动发送，其回复不会自动朗读。',
      'notice.noText': '这条回复没有可朗读的文本。',
      'notice.insertConflict': '草稿已变化，请手动插入转写。',
      'notice.insertFailed': '无法插入转写，请重试。',
      'notice.hangUpBlocked': '待确认的转写未能插入，通话保持开启，请先插入或丢弃它。',
      'notice.replyStopped': '朗读已停止，不会自动继续；如需重听，可在聊天中使用“朗读”。',
      'notice.thinkingStopped': '思考已打断，不会自动继续；如需回复可以重新提问。',
      'error.micUnavailable': '当前浏览器无法使用麦克风录音。',
      'error.micPermission': '麦克风权限被拒绝。',
      'error.micDeviceMissing': '未找到麦克风。',
      'error.micEmpty': '没有录到音频。',
      'error.micInterrupted': '麦克风被中断。',
      'error.micCancelled': '录音已取消。',
      'error.recordFailed': '录音失败。',
      'error.transcribe': '转写失败。',
      'error.read': '朗读回复失败。',
      'error.audioUnavailable': '音频播放不可用。',
      'error.emptyTranscript': '没有识别到内容。',
      'error.tooLarge': '录音文件过大。',
      'error.limits': '无法加载语音设置，请检查语音服务后重试。',
      'error.sendFailed': '消息未被接受，仍保留在输入框中。',
      'error.cancelFailed': '未能取消当前回复；它可能仍会继续。必要时请挂断。',
      'error.signIn': '请登录 DeepSeek 或配置 API Key 后使用语音服务。',
      'error.quota': '语音额度已用尽。',
      'error.unavailable': '语音服务暂时不可用。',
      'error.timeout': '语音请求超时。',
      'error.rateLimited': '语音请求过于频繁。',
      'error.serviceError': '语音服务出错。',
      'error.apiKeyInvalid': 'DeepSeek API Key 无效。',
      'error.invalidAudio': '这段录音无法识别，请重新录音。',
      'error.textRejected': '这段回复无法朗读。',
    }

    const en = {
      'call.start': 'Start voice call',
      'call.hangUp': 'Hang up',
      'call.region': 'Voice call',
      'call.options': 'Voice options',
      'state.ready': 'Ready',
      'state.preparing': 'Preparing voice…',
      'state.listening': 'Listening…',
      'state.hearing': 'Hearing you…',
      'state.requesting': 'Requesting microphone…',
      'state.recording': 'Recording',
      'state.transcribing': 'Transcribing…',
      'state.thinking': 'Waiting for reply…',
      'state.speaking': 'Speaking…',
      'status.pending': 'Transcript',
      'status.needsAttention': 'Needs your attention in chat (approval or question)',
      'action.talk': 'Talk',
      'action.listen': 'Listen',
      'action.pauseListening': 'Pause listening',
      'action.discardUtterance': 'Discard utterance',
      'action.stopTurn': 'Stop and transcribe',
      'action.stopSpeaking': 'Stop speaking',
      'action.stopWaiting': 'Interrupt reply',
      'action.insertTranscript': 'Insert transcript',
      'action.discardTranscript': 'Discard',
      'option.autoSend': 'Auto-send',
      'option.autoRead': 'Read replies',
      'option.handsFree': 'Hands-free',
      'option.bargeSensitive': 'Sensitive barge-in',
      'option.fastChat': 'Fast chat',
      'hint.autoReadNeedsAutoSend': 'Read replies applies to voice turns sent automatically.',
      'hint.handsFree': 'Hands-free: speak naturally and pause to finish your turn; you can speak to interrupt while waiting or reading.',
      'hint.bargeIn': 'Speak to interrupt the reply; if speaker playback self-triggers, turn off Sensitive barge-in or click Stop speaking.',
      'hint.bargeSensitive': 'Sensitive barge-in lets normal speaking volume interrupt; turn it off if speaker playback self-triggers.',
      'hint.fastChat': 'Fast chat: using the lowest offered reasoning effort for this call and attempting to restore your prior setting on hang-up.',
      'hint.fastChatPaused': 'Fast chat paused: you changed the model or reasoning effort during this call.',
      'hint.fastChatUnavailable': 'Fast chat could not lower the current model’s thinking effort; replies may still be slow.',
      'hint.interruptReply': 'While waiting, click Interrupt reply to cancel the current reply.',
      'hint.interruptReplyVoice': 'While waiting, speak to interrupt or click Interrupt reply to cancel the current reply.',
      'hint.waitForListening': 'Wait for “Listening…” before speaking.',
      'hint.autoSendOff': 'Auto-send is off: transcripts stay in the composer for review, and listening pauses.',
      'hint.listeningPaused': 'Listening is paused. Click Listen to continue.',
      'notice.inserted': 'Transcript inserted.',
      'notice.review': 'Transcript inserted for review; auto-send was skipped, so its reply will not be read automatically.',
      'notice.noText': 'This reply has no readable text.',
      'notice.insertConflict': 'The draft changed. Insert the transcript manually.',
      'notice.insertFailed': 'The transcript could not be inserted. Try again.',
      'notice.hangUpBlocked': 'The call stayed open because the held transcript could not be inserted. Insert or discard it first.',
      'notice.replyStopped': 'Reading stopped and will not resume; use Read aloud in chat to hear it again.',
      'notice.thinkingStopped': 'Thinking was interrupted and will not resume; ask again if you still need a reply.',
      'error.micUnavailable': 'Microphone recording is unavailable in this browser.',
      'error.micPermission': 'Microphone permission was denied.',
      'error.micDeviceMissing': 'No microphone was found.',
      'error.micEmpty': 'No audio was recorded.',
      'error.micInterrupted': 'The microphone was interrupted.',
      'error.micCancelled': 'Recording was cancelled.',
      'error.recordFailed': 'Recording failed.',
      'error.transcribe': 'Transcription failed.',
      'error.read': 'Reading the reply aloud failed.',
      'error.audioUnavailable': 'Audio playback is unavailable.',
      'error.emptyTranscript': 'Nothing was recognized.',
      'error.tooLarge': 'The recording is too large.',
      'error.limits': 'Could not load speech settings. Check the speech service and try again.',
      'error.sendFailed': 'The message was not accepted. It remains in the composer.',
      'error.cancelFailed': 'Could not cancel the active reply; it may still finish. Hang up if needed.',
      'error.signIn': 'Sign in to DeepSeek or configure an API key to use speech.',
      'error.quota': 'The speech quota is exhausted.',
      'error.unavailable': 'The speech service is temporarily unavailable.',
      'error.timeout': 'The speech request timed out.',
      'error.rateLimited': 'Too many speech requests.',
      'error.serviceError': 'The speech service returned an error.',
      'error.apiKeyInvalid': 'The DeepSeek API key is invalid.',
      'error.invalidAudio': 'The recording could not be recognized. Please record again.',
      'error.textRejected': 'This reply cannot be read aloud.',
    }

    function loadOptions() {
      try {
        const raw = window.localStorage.getItem(OPTIONS_KEY)
        if (!raw) return { ...DEFAULT_OPTIONS }
        const parsed = JSON.parse(raw)
        return {
          autoSend: typeof parsed.autoSend === 'boolean' ? parsed.autoSend : DEFAULT_OPTIONS.autoSend,
          autoRead: typeof parsed.autoRead === 'boolean' ? parsed.autoRead : DEFAULT_OPTIONS.autoRead,
          handsFree: typeof parsed.handsFree === 'boolean' ? parsed.handsFree : DEFAULT_OPTIONS.handsFree,
          fastChat: typeof parsed.fastChat === 'boolean' ? parsed.fastChat : DEFAULT_OPTIONS.fastChat,
          bargeSensitive: typeof parsed.bargeSensitive === 'boolean' ? parsed.bargeSensitive : DEFAULT_OPTIONS.bargeSensitive,
        }
      } catch (_error) {
        return { ...DEFAULT_OPTIONS }
      }
    }

    function saveOptions(options) {
      try {
        window.localStorage.setItem(OPTIONS_KEY, JSON.stringify(options))
      } catch (_error) {
        // Browser storage can be unavailable in private contexts; the in-memory option still applies.
      }
    }

    function createStore(initial) {
      let state = initial
      const listeners = new Set()
      return {
        get: () => state,
        set(next) {
          if (Object.is(next, state)) return
          state = next
          for (const listener of [...listeners]) {
            try { listener() } catch (error) { console.error('dsh-plugin-voice-chat store listener failed', error) }
          }
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
      }
    }

    function useStore(store) {
      const [value, setValue] = React.useState(() => store.get())
      React.useEffect(() => {
        const update = () => { setValue(store.get()) }
        update()
        return store.subscribe(update)
      }, [store])
      return value
    }

    function errorText(error) {
      if (error === undefined || error === null) return ''
      if (typeof error === 'string') return error
      if (typeof error.message === 'string' && error.message !== '') return error.message
      if (typeof error.code === 'string' && error.code !== '') return error.code
      try { return JSON.stringify(error) } catch (_error) { return String(error) }
    }

    function unwrapRemote(result) {
      if (result !== null && typeof result === 'object' && result.ok === true) return result.value
      if (result !== null && typeof result === 'object' && result.ok === false) {
        throw result.error === undefined ? new Error('Remote call failed') : result.error
      }
      return result
    }

    function recordingFailure(error) {
      if (error && typeof error.kind === 'string') {
        return { key: RECORDING_ERROR_KEYS[error.kind] || 'error.recordFailed' }
      }
      return { key: 'error.recordFailed', ...(errorText(error) ? { detail: errorText(error) } : {}) }
    }

    function transcribeFailure(error) {
      const code = error && error.code === 'speech/transcription-failed' && error.details
        ? error.details.code : undefined
      const mapped = code && TRANSCRIBE_ERROR_KEYS[code]
      if (mapped) return { key: mapped }
      return { key: 'error.transcribe', ...(errorText(error) ? { detail: errorText(error) } : {}) }
    }

    function readFailure(error) {
      const code = error && error.code === 'readAloud/synthesis-failed' && error.details
        ? error.details.code : undefined
      const mapped = code && TRANSCRIBE_ERROR_KEYS[code]
      if (mapped) return { key: mapped }
      return { key: 'error.read', ...(errorText(error) ? { detail: errorText(error) } : {}) }
    }

    const HIDDEN_REASONING_OFF_PROVIDERS = new Set(['deepseek-account', 'deepseek-official'])

    function normalizeModelSelection(value) {
      if (value === undefined) return undefined
      if (value === null || typeof value !== 'object') return null
      if (typeof value.provider !== 'string' || typeof value.model !== 'string') return undefined
      return {
        provider: value.provider,
        model: value.model,
        ...(typeof value.reasoningEffort === 'string' && value.reasoningEffort !== ''
          ? { reasoningEffort: value.reasoningEffort } : {}),
      }
    }

    function sameModelSelection(left, right) {
      if (!left || !right) return left === right
      return left.provider === right.provider && left.model === right.model
        && (left.reasoningEffort ?? '') === (right.reasoningEffort ?? '')
    }

    function findCatalogModel(catalog, selection) {
      if (!catalog || !Array.isArray(catalog.groups) || !selection) return null
      const group = catalog.groups.find(item => item && item.id === selection.provider)
      if (!group || !Array.isArray(group.models)) return null
      return group.models.find(model => model && model.id === selection.model) || null
    }

    function chooseFastChatSelection(selection, catalog) {
      const model = findCatalogModel(catalog, selection)
      const reasoning = model && model.reasoning
      if (!model || !reasoning || !Array.isArray(reasoning.efforts) || reasoning.efforts.length === 0) return null
      const efforts = reasoning.efforts.filter(effort => effort && typeof effort.id === 'string')
      if (efforts.length === 0) return null
      const offered = HIDDEN_REASONING_OFF_PROVIDERS.has(selection.provider)
        ? efforts.filter(effort => effort.id !== 'off' || effort.id === reasoning.defaultEffort)
        : efforts
      if (offered.length === 0) return null
      const currentId = selection.reasoningEffort ?? reasoning.defaultEffort
      if (currentId === undefined) return null
      const currentIndex = efforts.findIndex(effort => effort.id === currentId)
      if (currentIndex === -1) return null
      const lower = offered.find((effort) => {
        const index = efforts.findIndex(item => item.id === effort.id)
        return index !== -1 && index < currentIndex
      })
      if (!lower) return null
      return { provider: selection.provider, model: selection.model, reasoningEffort: lower.id }
    }

    function interruptedAssistant(value) {
      return Boolean(value && typeof value === 'object'
        && (value.status === 'interrupted' || (value.finalNode && value.finalNode.interrupted === true)))
    }

    function interruptedTurnTail(snapshot, keys, closing) {
      if (interruptedAssistant(closing)) return true
      const closingSeq = closing && closing.finalNode && Number.isFinite(closing.finalNode.seq)
        ? closing.finalNode.seq : null
      for (const key of keys) {
        const node = snapshot.nodes.get(key)
        if (!node || node.kind !== 'assistant-step') continue
        const data = node.data || {}
        if (!interruptedAssistant(data)) continue
        const seq = data.finalNode && Number.isFinite(data.finalNode.seq) ? data.finalNode.seq : null
        if (closingSeq === null || seq === null || seq > closingSeq) return true
      }
      return false
    }

    function latestCompletedKey(snapshot) {
      try {
        if (!snapshot || !snapshot.timeline || !snapshot.locations || !snapshot.nodes) return ''
        const turns = snapshot.timeline.turnOrder
        if (!turns || typeof turns.length !== 'number') return ''
        for (let index = turns.length - 1; index >= 0; index -= 1) {
          const turn = turns[index]
          const keys = snapshot.locations.getTurn(turn)
          if (!keys) continue
          let skipped = false
          for (const key of keys) {
            const node = snapshot.nodes.get(key)
            if (!node || node.kind !== 'turn-tail') continue
            const data = node.data || {}
            const closing = data.closing
            if (interruptedTurnTail(snapshot, keys, closing)) {
              skipped = true
              break
            }
            const messageId = closing && closing.finalNode && typeof closing.finalNode.messageId === 'string'
              ? closing.finalNode.messageId : ''
            return `${data.turn ?? turn}|${messageId}`
          }
          if (skipped) continue
        }
        return ''
      } catch (_error) {
        return ''
      }
    }

    function baselineFromKey(key) {
      if (typeof key !== 'string' || key === '') return null
      const separator = key.indexOf('|')
      const turn = Number(key.slice(0, separator))
      return Number.isFinite(turn) ? turn : null
    }

    function formatDuration(seconds) {
      const total = Math.max(0, Math.floor(seconds))
      return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
    }

    function withTimeout(promise, milliseconds) {
      let timer
      return Promise.race([
        Promise.resolve(promise),
        new Promise((_resolve, reject) => {
          timer = setTimeout(() => { reject(new Error('timeout')) }, milliseconds)
        }),
      ]).finally(() => { clearTimeout(timer) })
    }

    function encodeWav(samples) {
      const bytes = new Uint8Array(44 + samples.length * 2)
      const view = new DataView(bytes.buffer)
      const text = (at, value) => { for (let i = 0; i < value.length; i += 1) bytes[at + i] = value.charCodeAt(i) }
      text(0, 'RIFF')
      view.setUint32(4, bytes.length - 8, true)
      text(8, 'WAVE')
      text(12, 'fmt ')
      view.setUint32(16, 16, true)
      view.setUint16(20, 1, true)
      view.setUint16(22, 1, true)
      view.setUint32(24, 16000, true)
      view.setUint32(28, 32000, true)
      view.setUint16(32, 2, true)
      view.setUint16(34, 16, true)
      text(36, 'data')
      view.setUint32(40, samples.length * 2, true)
      for (let i = 0; i < samples.length; i += 1) {
        const sample = Math.max(-1, Math.min(1, samples[i]))
        view.setInt16(44 + i * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true)
      }
      return bytes
    }

    function audioBase64(bytes) {
      let text = ''
      for (let i = 0; i < bytes.length; i += 8192) {
        text += String.fromCharCode(...bytes.subarray(i, i + 8192))
      }
      return btoa(text)
    }

    function base64Bytes(text) {
      const binary = atob(text)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
      return bytes
    }

    class RecordingFailure extends Error {
      constructor(kind) {
        super(kind)
        this.name = 'RecordingFailure'
        this.kind = kind
      }
    }

    class MicrophoneRecorder {
      constructor() {
        this.stream = undefined
        this.recorder = undefined
        this.lifetime = new AbortController()
        this.chunks = []
        this.disposal = undefined
      }

      async start(onInterrupted) {
        if (typeof window.MediaRecorder === 'undefined') throw new RecordingFailure('unavailable')
        const mediaDevices = navigator.mediaDevices
        if (!mediaDevices || typeof mediaDevices.getUserMedia !== 'function') throw new RecordingFailure('unavailable')
        let stream
        try {
          stream = await mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true },
            video: false,
          })
        } catch (error) {
          if (error && error.name === 'NotAllowedError') throw new RecordingFailure('permission')
          if (error && (error.name === 'NotFoundError' || error.name === 'OverconstrainedError')) {
            throw new RecordingFailure('deviceMissing')
          }
          throw error
        }
        if (this.lifetime.signal.aborted) {
          for (const track of stream.getTracks()) track.stop()
          throw new RecordingFailure('cancelled')
        }
        this.stream = stream
        try {
          for (const track of stream.getTracks()) {
            track.addEventListener('ended', () => {
              if (this.lifetime.signal.aborted || !this.recorder || this.recorder.state !== 'recording') return
              void this.dispose()
              try { onInterrupted?.(new RecordingFailure('interrupted')) } catch (error) { console.error('dsh-plugin-voice-chat microphone error handler failed', error) }
            }, { signal: this.lifetime.signal })
          }
          this.recorder = new window.MediaRecorder(stream)
          this.recorder.ondataavailable = (event) => {
            if (this.lifetime.signal.aborted) return
            if (event.data && event.data.size > 0) this.chunks.push(event.data)
          }
          this.recorder.onerror = () => {
            if (this.lifetime.signal.aborted) return
            void this.dispose()
            try { onInterrupted?.(new RecordingFailure('recordingFailed')) } catch (error) { console.error('dsh-plugin-voice-chat recorder error handler failed', error) }
          }
          this.recorder.start()
        } catch (error) {
          await this.dispose()
          throw error
        }
      }

      async stop(maxDurationSeconds) {
        const recorder = this.recorder
        if (!recorder || recorder.state !== 'recording') {
          await this.dispose()
          throw new RecordingFailure('empty')
        }
        try {
          await new Promise((resolve, reject) => {
            recorder.onstop = () => { resolve() }
            recorder.onerror = () => { reject(new RecordingFailure('recordingFailed')) }
            recorder.stop()
          })
          this.stopTracks()
          if (this.lifetime.signal.aborted) throw new RecordingFailure('cancelled')
          const blob = new Blob(this.chunks, { type: recorder.mimeType })
          if (blob.size === 0) throw new RecordingFailure('empty')
          const decodeContext = new window.OfflineAudioContext(1, 1, 16000)
          const decoded = await decodeContext.decodeAudioData(await blob.arrayBuffer())
          if (this.lifetime.signal.aborted) throw new RecordingFailure('cancelled')
          const seconds = Math.min(decoded.duration, maxDurationSeconds)
          const offline = new window.OfflineAudioContext(1, Math.max(1, Math.floor(seconds * 16000)), 16000)
          const source = offline.createBufferSource()
          source.buffer = decoded
          source.connect(offline.destination)
          source.start()
          const resampled = await offline.startRendering()
          if (this.lifetime.signal.aborted) throw new RecordingFailure('cancelled')
          return encodeWav(resampled.getChannelData(0))
        } finally {
          await this.dispose()
        }
      }

      stopTracks() {
        if (!this.stream) return
        for (const track of this.stream.getTracks()) track.stop()
        this.stream = undefined
      }

      dispose() {
        if (!this.disposal) this.disposal = this.release()
        return this.disposal
      }

      async release() {
        this.lifetime.abort(new RecordingFailure('cancelled'))
        if (this.recorder && this.recorder.state === 'recording') {
          try { this.recorder.stop() } catch (_error) { /* the recorder may already be stopping */ }
        }
        this.stopTracks()
        this.recorder = undefined
        this.chunks = []
      }
    }

    class SpeechSegmenter {
      constructor({ sampleRate, maxDurationSeconds, noiseState, bargeIn = false, bargeSensitive = true, onCalibrated, onSpeechStart, onSpeechCancelled, onUtterance }) {
        this.sampleRate = sampleRate
        this.maxSamples = Math.max(1, Math.floor(maxDurationSeconds * sampleRate))
        this.noiseState = noiseState && typeof noiseState === 'object' ? noiseState : null
        const seeded = this.noiseState && Number.isFinite(this.noiseState.value) && this.noiseState.value >= 0
        this.bargeIn = Boolean(bargeIn)
        this.bargeSensitive = Boolean(bargeSensitive)
        this.onCalibrated = onCalibrated
        this.onSpeechStart = onSpeechStart
        this.onSpeechCancelled = onSpeechCancelled
        this.onUtterance = onUtterance
        this.preRollLimit = Math.max(1, Math.floor(VAD_PRE_ROLL_MS * sampleRate / 1000))
        this.tailSamples = Math.max(1, Math.floor(VAD_TAIL_MS * sampleRate / 1000))
        this.state = seeded ? 'idle' : 'calibrating'
        this.calibrated = Boolean(seeded)
        this.calibrationFrames = []
        this.calibrationMs = 0
        this.noiseFloor = seeded ? this.noiseState.value : 0
        this.candidateMs = 0
        this.preRoll = []
        this.preRollSize = 0
        this.chunks = []
        this.totalSamples = 0
        this.lastVoicedAt = 0
        this.voicedMs = 0
        this.silenceMs = 0
        this.endThreshold = VAD_START_MIN_RMS
        this.ended = false
      }

      normalThreshold() {
        return Math.max(VAD_START_MIN_RMS, this.noiseFloor * VAD_START_NOISE_FACTOR + VAD_START_NOISE_MARGIN)
      }

      detectionThreshold() {
        if (!this.bargeIn) return this.normalThreshold()
        if (this.bargeSensitive) return this.normalThreshold()
        return Math.max(VAD_BARGE_IN_MIN_RMS, this.noiseFloor * VAD_BARGE_IN_NOISE_FACTOR + VAD_BARGE_IN_NOISE_MARGIN)
      }

      bargeOnsetMs() {
        if (!this.bargeIn) return VAD_ONSET_MS
        return this.bargeSensitive ? VAD_BARGE_IN_SENSITIVE_ONSET_MS : VAD_BARGE_IN_ONSET_MS
      }

      setBargeIn(value, { resetIdle = false } = {}) {
        this.bargeIn = Boolean(value)
        if (resetIdle && this.state === 'idle') {
          this.candidateMs = 0
        }
      }

      setBargeSensitive(value) {
        const next = Boolean(value)
        if (this.bargeSensitive === next) return
        this.bargeSensitive = next
        if (this.state === 'idle') this.candidateMs = 0
      }

      push(input) {
        if (this.ended || !input || input.length === 0) return
        const samples = new Float32Array(input)
        const durationMs = samples.length / this.sampleRate * 1000
        let sum = 0
        for (let index = 0; index < samples.length; index += 1) {
          sum += samples[index] * samples[index]
        }
        const rms = Math.sqrt(sum / samples.length)
        if (this.state === 'calibrating') {
          this.calibrationFrames.push(rms)
          this.calibrationMs += durationMs
          if (this.calibrationMs >= VAD_CALIBRATION_MS && this.calibrationFrames.length >= VAD_CALIBRATION_MIN_FRAMES) {
            this.finishCalibration()
          }
          return
        }
        if (this.state === 'idle') {
          const startThreshold = this.detectionThreshold()
          this.pushPreRoll(samples)
          if (rms > startThreshold) {
            this.candidateMs += durationMs
            if (this.candidateMs >= this.bargeOnsetMs()) this.beginSpeech()
          } else {
            this.candidateMs = 0
            if (!this.bargeIn) {
              const alpha = rms < this.noiseFloor ? VAD_NOISE_ALPHA_DOWN : VAD_NOISE_ALPHA_UP
              this.noiseFloor = this.noiseFloor * (1 - alpha) + rms * alpha
              if (this.noiseState) this.noiseState.value = this.noiseFloor
            }
          }
          return
        }
        this.chunks.push(samples)
        this.totalSamples += samples.length
        if (rms <= this.endThreshold) {
          this.silenceMs += durationMs
        } else {
          this.silenceMs = 0
          this.voicedMs += durationMs
          this.lastVoicedAt = this.totalSamples
        }
        if (this.totalSamples >= this.maxSamples) this.finish('max')
        else if (this.silenceMs >= VAD_ENDPOINT_SILENCE_MS) this.finish()
      }

      finishCalibration() {
        const frames = this.calibrationFrames
        let firstSettled = 0
        const peak = Math.max(...frames)
        const warmupThreshold = peak * 0.5
        while (firstSettled < frames.length - 1 && frames[firstSettled] < warmupThreshold) firstSettled += 1
        const values = frames.slice(firstSettled).sort((left, right) => left - right)
        const index = Math.min(values.length - 1, Math.floor(values.length * 0.33))
        this.noiseFloor = Math.min(values[index], VAD_CALIBRATION_FLOOR_CAP)
        this.calibrationFrames = []
        this.calibrationMs = 0
        this.calibrated = true
        this.state = 'idle'
        this.candidateMs = 0
        this.preRoll = []
        this.preRollSize = 0
        if (this.noiseState) this.noiseState.value = this.noiseFloor
        try { this.onCalibrated?.() } catch (error) { console.error('dsh-plugin-voice-chat calibration handler failed', error) }
      }

      pushPreRoll(samples) {
        this.preRoll.push(samples)
        this.preRollSize += samples.length
        while (this.preRollSize > this.preRollLimit && this.preRoll.length > 1) {
          const removed = this.preRoll.shift()
          this.preRollSize -= removed.length
        }
      }

      beginSpeech() {
        const onsetMs = this.bargeOnsetMs()
        this.state = 'speech'
        this.chunks = this.preRoll.slice()
        this.totalSamples = this.preRollSize
        this.lastVoicedAt = this.totalSamples
        // A barge-in onset only confirms sustained loudness; require the normal
        // minimum of post-onset speech before emitting an utterance.
        this.voicedMs = this.bargeIn ? 0 : Math.max(onsetMs, this.candidateMs)
        this.preRoll = []
        this.preRollSize = 0
        this.candidateMs = 0
        this.endThreshold = this.normalThreshold()
        this.silenceMs = 0
        try { this.onSpeechStart?.() } catch (error) { console.error('dsh-plugin-voice-chat speech-start handler failed', error) }
        if (this.totalSamples >= this.maxSamples) this.finish('max')
      }

      finish(reason) {
        if (this.ended) return
        const manual = reason === 'manual'
        if (!manual && this.voicedMs < VAD_MIN_SPEECH_MS) {
          this.reset()
          try { this.onSpeechCancelled?.() } catch (error) { console.error('dsh-plugin-voice-chat speech-cancel handler failed', error) }
          return
        }
        if (this.totalSamples === 0) {
          this.reset()
          return
        }
        const wanted = manual
          ? Math.min(this.totalSamples, this.maxSamples)
          : Math.min(this.totalSamples, this.maxSamples, this.lastVoicedAt + this.tailSamples)
        const length = Math.max(1, wanted)
        const samples = new Float32Array(length)
        let offset = 0
        for (const chunk of this.chunks) {
          if (offset >= length) break
          const take = Math.min(chunk.length, length - offset)
          samples.set(chunk.subarray(0, take), offset)
          offset += take
        }
        this.ended = true
        try { this.onUtterance?.(samples, reason) } catch (error) { console.error('dsh-plugin-voice-chat utterance handler failed', error) }
      }

      forceEnd() {
        if (this.state === 'speech') this.finish('manual')
      }

      discard() {
        if (this.state !== 'speech') return
        this.reset()
        try { this.onSpeechCancelled?.() } catch (error) { console.error('dsh-plugin-voice-chat speech-cancel handler failed', error) }
      }

      reset() {
        this.state = 'idle'
        this.candidateMs = 0
        this.preRoll = []
        this.preRollSize = 0
        this.chunks = []
        this.totalSamples = 0
        this.lastVoicedAt = 0
        this.voicedMs = 0
        this.silenceMs = 0
      }
    }

    class HandsFreeListener {
      constructor({ audioContext, maxDurationSeconds, noiseState, bargeIn = false, bargeSensitive = true, onSpeechStart, onSpeechCancelled, onUtterance, onError }) {
        this.audioContext = audioContext
        this.maxDurationSeconds = maxDurationSeconds
        this.noiseState = noiseState && typeof noiseState === 'object' ? noiseState : null
        this.bargeIn = Boolean(bargeIn)
        this.bargeSensitive = Boolean(bargeSensitive)
        this.onSpeechStart = onSpeechStart
        this.onSpeechCancelled = onSpeechCancelled
        this.onUtterance = onUtterance
        this.onError = onError
        this.lifetime = new AbortController()
        this.stream = null
        this.source = null
        this.processor = null
        this.gain = null
        this.segmenter = null
        this.disposed = false
        this.failed = false
        this.emitted = false
        this.calibrated = Boolean(this.noiseState && Number.isFinite(this.noiseState.value) && this.noiseState.value >= 0)
        this.readyWaiters = []
        this.active = false
      }

      async start() {
        if (this.disposed) throw new RecordingFailure('cancelled')
        const mediaDevices = navigator.mediaDevices
        if (!mediaDevices || typeof mediaDevices.getUserMedia !== 'function') throw new RecordingFailure('unavailable')
        const context = this.audioContext
        if (!context || typeof context.createMediaStreamSource !== 'function'
          || typeof context.createScriptProcessor !== 'function' || typeof context.createGain !== 'function') {
          throw new RecordingFailure('unavailable')
        }
        await this.ensureRunningContext(context)
        if (this.lifetime.signal.aborted) throw new RecordingFailure('cancelled')
        let stream
        try {
          stream = await mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true },
            video: false,
          })
        } catch (error) {
          if (error && error.name === 'NotAllowedError') throw new RecordingFailure('permission')
          if (error && (error.name === 'NotFoundError' || error.name === 'OverconstrainedError')) {
            throw new RecordingFailure('deviceMissing')
          }
          throw error
        }
        if (this.lifetime.signal.aborted) {
          for (const track of stream.getTracks()) track.stop()
          throw new RecordingFailure('cancelled')
        }
        this.stream = stream
        try {
          for (const track of stream.getTracks()) {
            track.addEventListener('ended', () => {
              this.handleFailure(new RecordingFailure('interrupted'))
            }, { signal: this.lifetime.signal })
          }
          if (context.state !== 'running') await this.ensureRunningContext(context)
          if (this.lifetime.signal.aborted) throw new RecordingFailure('cancelled')
          if (context.state !== 'running') throw new RecordingFailure('unavailable')
          const source = context.createMediaStreamSource(stream)
          const processor = context.createScriptProcessor(VAD_PROCESSOR_BUFFER_SIZE, 1, 1)
          const gain = context.createGain()
          gain.gain.value = 0
          this.segmenter = new SpeechSegmenter({
            sampleRate: context.sampleRate,
            maxDurationSeconds: this.maxDurationSeconds,
            noiseState: this.noiseState,
            bargeIn: this.bargeIn,
            bargeSensitive: this.bargeSensitive,
            onCalibrated: () => { this.handleCalibrated() },
            onSpeechStart: () => {
              if (!this.disposed && !this.failed && !this.emitted) this.onSpeechStart?.()
            },
            onSpeechCancelled: () => {
              if (!this.disposed && !this.failed && !this.emitted) this.onSpeechCancelled?.()
            },
            onUtterance: (samples, reason) => { this.emit(samples, context.sampleRate, reason) },
          })
          processor.onaudioprocess = (event) => {
            if (this.disposed || this.failed || this.emitted) return
            const input = event && event.inputBuffer && event.inputBuffer.getChannelData(0)
            if (input && input.length > 0) this.segmenter.push(input)
          }
          source.connect(processor)
          processor.connect(gain)
          gain.connect(context.destination)
          this.source = source
          this.processor = processor
          this.gain = gain
          this.active = true
        } catch (error) {
          this.releaseAudio()
          throw error
        }
      }

      async ensureRunningContext(context) {
        if (context.state === 'running') return
        if (context.state === 'closed') throw new RecordingFailure('context')
        let timer = null
        try {
          await Promise.race([
            Promise.resolve().then(() => context.resume()),
            new Promise((resolve) => { timer = setTimeout(resolve, VAD_CONTEXT_RESUME_TIMEOUT_MS) }),
          ])
        } catch (_error) {
          throw new RecordingFailure('context')
        } finally {
          clearTimeout(timer)
        }
        if (this.lifetime.signal.aborted) throw new RecordingFailure('cancelled')
        if (context.state !== 'running') throw new RecordingFailure('context')
      }

      handleCalibrated() {
        if (this.disposed || this.failed || this.emitted) return
        this.calibrated = true
        const waiters = this.readyWaiters.splice(0)
        for (const resolve of waiters) {
          try { resolve() } catch (_error) { /* no-op */ }
        }
      }

      waitUntilReady() {
        if (this.calibrated) return Promise.resolve()
        if (this.disposed || this.failed || this.emitted) return Promise.reject(new RecordingFailure('cancelled'))
        return new Promise((resolve, reject) => {
          let settled = false
          let timer = null
          const cleanup = () => {
            if (timer) clearTimeout(timer)
            this.lifetime.signal.removeEventListener('abort', onAbort)
          }
          const finish = (callback, value) => {
            if (settled) return
            settled = true
            cleanup()
            callback(value)
          }
          function onAbort() { finish(reject, new RecordingFailure('cancelled')) }
          timer = setTimeout(() => finish(reject, new RecordingFailure('context')), VAD_CALIBRATION_TIMEOUT_MS)
          this.lifetime.signal.addEventListener('abort', onAbort, { once: true })
          this.readyWaiters.push(() => finish(resolve))
        })
      }

      promote() {
        if (!this.bargeIn) return
        this.bargeIn = false
        this.segmenter?.setBargeIn(false, { resetIdle: true })
      }

      setBargeSensitivity(value) {
        this.bargeSensitive = Boolean(value)
        this.segmenter?.setBargeSensitive(this.bargeSensitive)
      }

      emit(samples, sampleRate, reason) {
        if (this.emitted || this.failed) return
        this.emitted = true
        this.releaseAudio()
        try { this.onUtterance?.(samples, sampleRate, reason) } catch (error) { console.error('dsh-plugin-voice-chat utterance handler failed', error) }
      }

      handleFailure(failure) {
        if (this.disposed || this.failed || this.emitted) return
        this.failed = true
        this.releaseAudio()
        try { this.onError?.(failure) } catch (error) { console.error('dsh-plugin-voice-chat listening error handler failed', error) }
      }

      finishNow() {
        if (this.disposed || this.failed || this.emitted) return
        this.segmenter?.forceEnd()
      }

      discardUtterance() {
        if (this.disposed || this.failed || this.emitted) return
        this.segmenter?.discard()
      }

      releaseAudio() {
        this.active = false
        this.lifetime.abort(new RecordingFailure('cancelled'))
        if (this.processor) {
          try { this.processor.onaudioprocess = null } catch (_error) { /* already released */ }
          try { this.processor.disconnect() } catch (_error) { /* already released */ }
        }
        if (this.source) {
          try { this.source.disconnect() } catch (_error) { /* already released */ }
        }
        if (this.gain) {
          try { this.gain.disconnect() } catch (_error) { /* already released */ }
        }
        if (this.stream) {
          for (const track of this.stream.getTracks()) track.stop()
        }
        this.stream = null
        this.source = null
        this.processor = null
        this.gain = null
        this.segmenter = null
      }

      dispose() {
        if (this.disposed) return
        this.disposed = true
        this.releaseAudio()
      }
    }

    async function samplesToWav(samples, sampleRate, maxDurationSeconds) {
      const seconds = Math.min(samples.length / sampleRate, maxDurationSeconds)
      const wanted = Math.max(1, Math.floor(seconds * 16000))
      if (sampleRate === 16000) {
        return encodeWav(samples.subarray(0, Math.min(samples.length, wanted)))
      }
      if (typeof window.AudioBuffer !== 'function') throw new Error('AudioBuffer unavailable')
      const buffer = new window.AudioBuffer({ length: samples.length, numberOfChannels: 1, sampleRate })
      buffer.copyToChannel(samples, 0)
      const offline = new window.OfflineAudioContext(1, wanted, 16000)
      const source = offline.createBufferSource()
      source.buffer = buffer
      source.connect(offline.destination)
      source.start()
      const rendered = await offline.startRendering()
      return encodeWav(rendered.getChannelData(0))
    }

    function createPcmPlayer(context) {
      const playing = new Set()
      let end = 0
      let stopped = false
      return {
        enqueue(base64, sampleRate) {
          if (stopped) return
          const pcm = base64Bytes(base64)
          if (pcm.byteLength < 2) return
          const view = new DataView(pcm.buffer, pcm.byteOffset, pcm.byteLength)
          const length = pcm.byteLength >> 1
          const buffer = context.createBuffer(1, length, sampleRate)
          const channel = buffer.getChannelData(0)
          for (let index = 0; index < length; index += 1) {
            channel[index] = view.getInt16(index * 2, true) / 32768
          }
          const source = context.createBufferSource()
          source.buffer = buffer
          source.connect(context.destination)
          const startAt = Math.max(end, context.currentTime + 0.03)
          source.start(startAt)
          end = startAt + buffer.duration
          playing.add(source)
          source.addEventListener('ended', () => { playing.delete(source) }, { once: true })
        },
        bufferedSeconds() {
          return stopped ? 0 : Math.max(0, end - context.currentTime)
        },
        stop() {
          stopped = true
          for (const source of playing) {
            try { source.stop() } catch (_error) { /* already stopped */ }
          }
          playing.clear()
          end = 0
        },
      }
    }

    function wait(ms, signal) {
      return new Promise((resolve) => {
        if (signal.aborted) { resolve(); return }
        const done = () => {
          clearTimeout(timer)
          signal.removeEventListener('abort', done)
          resolve()
        }
        const timer = setTimeout(done, ms)
        signal.addEventListener('abort', done, { once: true })
      })
    }

    async function waitForBuffer(player, belowMilliseconds, signal) {
      while (!signal.aborted && player.bufferedSeconds() * 1000 > belowMilliseconds) {
        await wait(50, signal)
      }
    }

    class VoiceCallController {
      constructor({ speech, readAloud, blocks, modelApi, turnCancel }) {
        const options = loadOptions()
        this.voiceInput = speech
        this.readAloud = readAloud
        this.modelApi = modelApi || null
        this.turnCancel = typeof turnCancel === 'function' ? turnCancel : null
        this.composerBlocks = blocks || null
        this.state = createStore({
          phase: 'idle',
          sessionId: null,
          error: null,
          notice: null,
          pendingTranscript: null,
          pendingSubmission: null,
          focusRequest: null,
          limitsLoaded: false,
          awaitingTurn: null,
          autoSend: options.autoSend,
          autoRead: options.autoRead,
          handsFree: options.handsFree,
          fastChat: options.fastChat,
          bargeSensitive: options.bargeSensitive,
          fastChatState: 'idle',
          bargeArmed: false,
        })
        this.recording = null
        this.recordingRun = 0
        this.turnAbort = null
        this.readRun = 0
        this.readAbort = null
        this.player = null
        this.audioContext = null
        this.maxDurationSeconds = DEFAULT_MAX_DURATION
        this.maxAudioBytes = null
        this.focusSeq = 0
        this.callRun = 0
        this.listener = null
        this.listenRun = 0
        this.transcriptHandler = null
        this.emptyAutoTurns = 0
        this.replyFloor = null
        this.awaitingTurnClamped = false
        this.thinkingBargeAllowed = false
        this.thinkingBargeGuard = null
        this.noiseState = { value: null }
        this.currentModelSelection = undefined
        this.fastChatAttempted = false
        this.fastChatApplied = null
        this.fastChatPrevious = null
        this.fastChatSessionId = null
        this.fastChatRun = 0
        this.fastChatRestoreRun = 0
        this.fastChatRestoreTimer = null
        this.fastChatRestorePending = null
        this.fastChatPendingEnsure = null
        this.fastChatUserChanged = false
        this.fastChatAppliedObserved = false
        this.fastChatBaseline = undefined
        this.fastChatExpected = null
        this.disposed = false
      }

      setState(patch) {
        this.state.set({ ...this.state.get(), ...patch })
      }

      ensureAudioContext() {
        if (this.audioContext) return this.audioContext
        const Ctor = window.AudioContext || window.webkitAudioContext
        if (typeof Ctor !== 'function') return null
        try {
          const context = new Ctor()
          this.audioContext = context
          if (context.state === 'suspended') void context.resume().catch(() => undefined)
          return context
        } catch (error) {
          console.error('dsh-plugin-voice-chat audio output unavailable', error)
          return null
        }
      }

      async loadLimits(sessionId, run = this.callRun) {
        let failed = false
        try {
          const catalog = unwrapRemote(await withTimeout(this.voiceInput.catalog(), CATALOG_TIMEOUT_MS))
          if (this.callRun !== run) return
          if (this.state.get().sessionId !== sessionId || this.state.get().phase === 'idle') return
          if (catalog && Number.isFinite(catalog.maxDurationSeconds) && catalog.maxDurationSeconds > 0) {
            this.maxDurationSeconds = catalog.maxDurationSeconds
          }
          if (catalog && Number.isFinite(catalog.maxAudioBytes) && catalog.maxAudioBytes > 0) {
            this.maxAudioBytes = catalog.maxAudioBytes
          }
        } catch (_error) {
          failed = true
        } finally {
          if (this.callRun === run && this.state.get().sessionId === sessionId && this.state.get().phase !== 'idle') {
            if (failed) {
              this.setState({ limitsLoaded: true, error: { key: 'error.limits' }, notice: null })
            } else {
              this.setState({ limitsLoaded: true })
              this.resumeHandsFree()
            }
          }
        }
      }

      startCall(sessionId) {
        if (this.disposed || this.state.get().phase !== 'idle') return
        this.callRun += 1
        const run = this.callRun
        this.maxDurationSeconds = DEFAULT_MAX_DURATION
        this.maxAudioBytes = null
        this.emptyAutoTurns = 0
        this.replyFloor = null
        this.awaitingTurnClamped = false
        this.thinkingBargeAllowed = false
        this.noiseState = { value: null }
        this.fastChatRun += 1
        this.fastChatRestoreRun += 1
        this.fastChatRestorePending = null
        this.fastChatPendingEnsure = null
        if (this.fastChatRestoreTimer) {
          clearTimeout(this.fastChatRestoreTimer)
          this.fastChatRestoreTimer = null
        }
        this.fastChatAttempted = false
        this.fastChatApplied = null
        this.fastChatPrevious = null
        this.fastChatSessionId = null
        this.fastChatUserChanged = false
        this.fastChatAppliedObserved = false
        this.fastChatBaseline = undefined
        this.fastChatExpected = null
        this.ensureAudioContext()
        this.setState({
          phase: 'ready',
          sessionId,
          error: null,
          notice: null,
          pendingTranscript: null,
          pendingSubmission: null,
          focusRequest: null,
          limitsLoaded: false,
          awaitingTurn: null,
          fastChatState: 'idle',
          bargeArmed: false,
        })
        void this.loadLimits(sessionId, run)
      }

      toggleCall(sessionId) {
        const current = this.state.get()
        if (current.phase !== 'idle' && current.sessionId === sessionId) {
          this.hangUp()
          return
        }
        if (current.phase !== 'idle') this.hangUp()
        this.startCall(sessionId)
      }

      hangUp() {
        this.callRun += 1
        this.maxDurationSeconds = DEFAULT_MAX_DURATION
        this.maxAudioBytes = null
        this.emptyAutoTurns = 0
        this.replyFloor = null
        this.thinkingBargeAllowed = false
        this.noiseState = { value: null }
        this.fastChatPendingEnsure = null
        this.listenRun += 1
        const listener = this.listener
        this.listener = null
        if (listener) {
          try { listener.dispose() } catch (_error) { /* already released */ }
        }
        this.transcriptHandler = null
        this.recordingRun += 1
        const recording = this.recording
        this.recording = null
        const turnAbort = this.turnAbort
        this.turnAbort = null
        if (turnAbort) turnAbort.abort()
        if (recording) void recording.dispose().catch(() => undefined)
        this.readRun += 1
        const readAbort = this.readAbort
        this.readAbort = null
        if (readAbort) readAbort.abort()
        if (this.player) { this.player.stop(); this.player = null }
        const context = this.audioContext
        this.audioContext = null
        if (context) {
          try {
            if (context.state !== 'closed') void context.close().catch(() => undefined)
          } catch (_error) { /* closing is best effort */ }
        }
        this.setState({
          phase: 'idle',
          sessionId: null,
          error: null,
          notice: null,
          pendingTranscript: null,
          pendingSubmission: null,
          focusRequest: null,
          limitsLoaded: false,
          awaitingTurn: null,
          fastChatState: 'idle',
          bargeArmed: false,
        })
        this.restoreFastChat()
      }

      dispose() {
        this.restoreFastChat()
        this.disposed = true
        this.hangUp()
      }

      setOptions(patch) {
        const current = this.state.get()
        const autoSend = typeof patch.autoSend === 'boolean' ? patch.autoSend : current.autoSend
        const autoRead = typeof patch.autoRead === 'boolean' ? patch.autoRead : current.autoRead
        const handsFree = typeof patch.handsFree === 'boolean' ? patch.handsFree : current.handsFree
        const fastChat = typeof patch.fastChat === 'boolean' ? patch.fastChat : current.fastChat
        const bargeSensitive = typeof patch.bargeSensitive === 'boolean' ? patch.bargeSensitive : current.bargeSensitive
        if (autoSend === current.autoSend && autoRead === current.autoRead
          && handsFree === current.handsFree && fastChat === current.fastChat
          && bargeSensitive === current.bargeSensitive) return
        saveOptions({ autoSend, autoRead, handsFree, fastChat, bargeSensitive })
        this.setState({ autoSend, autoRead, handsFree, fastChat, bargeSensitive })
        if (bargeSensitive !== current.bargeSensitive && this.listener && this.listener.bargeIn) {
          this.listener.setBargeSensitivity(bargeSensitive)
        }
        if (!autoRead && current.phase === 'speaking') this.interruptSpeech()
        if (!handsFree && current.handsFree) this.cancelListening()
        if (handsFree && !current.handsFree) {
          this.emptyAutoTurns = 0
          if (this.recording) this.cancelRecording()
          this.resumeHandsFree()
          const now = this.state.get()
          if (now.phase === 'speaking' && now.sessionId !== null) this.beginBargeIn(now.sessionId)
          if (now.phase === 'thinking') this.armThinkingBargeIn()
        }
        if (!fastChat && current.fastChat) void this.restoreFastChat()
        if (fastChat && !current.fastChat) {
          this.fastChatAttempted = false
        }
      }

      setCurrentModelSelection(selection) {
        const normalized = normalizeModelSelection(selection)
        if (!normalized) {
          this.currentModelSelection = normalized
          return
        }
        // Ignore the projection echo of a selection this controller is actively
        // applying; otherwise the Host's own confirmation would look like a manual change.
        if (!this.fastChatApplied && this.fastChatExpected
          && sameModelSelection(normalized, this.fastChatExpected)) {
          if (this.fastChatUserChanged) return
          this.currentModelSelection = normalized
          return
        }
        this.currentModelSelection = normalized
        if (this.fastChatApplied) {
          if (sameModelSelection(normalized, this.fastChatApplied)) {
            this.fastChatAppliedObserved = true
            return
          }
          if (this.fastChatAppliedObserved || !sameModelSelection(normalized, this.fastChatPrevious)) {
            this.fastChatUserChanged = true
            if (this.state.get().fastChatState !== 'paused') this.setState({ fastChatState: 'paused' })
          }
          return
        }
        if (this.fastChatAttempted && this.fastChatBaseline !== undefined
          && !sameModelSelection(normalized, this.fastChatBaseline)) {
          this.fastChatUserChanged = true
          const phaseState = this.state.get().fastChatState
          if (phaseState !== 'idle' && phaseState !== 'paused') this.setState({ fastChatState: 'paused' })
        }
      }

      ensureFastChat(sessionId) {
        const current = this.state.get()
        if (this.disposed || !current.fastChat || current.phase === 'idle' || current.sessionId !== sessionId) return
        if (this.fastChatAttempted || this.fastChatApplied) return
        if (this.currentModelSelection === undefined || !sessionId) return
        if (!this.modelApi) {
          this.fastChatAttempted = true
          this.setState({ fastChatState: 'unavailable' })
          return
        }
        if (this.fastChatRestorePending) {
          this.fastChatPendingEnsure = sessionId
          return
        }
        this.fastChatAttempted = true
        this.fastChatSessionId = sessionId
        const run = ++this.fastChatRun
        const requestedSelection = this.currentModelSelection
        this.fastChatBaseline = requestedSelection
        this.fastChatExpected = null
        this.fastChatUserChanged = false
        this.fastChatAppliedObserved = false
        this.setState({ fastChatState: 'applying' })
        void this.applyFastChat(run, sessionId, requestedSelection)
      }

      async applyFastChat(run, sessionId, requestedSelection) {
        try {
          const catalog = unwrapRemote(await withTimeout(this.modelApi.catalog(), FAST_CHAT_TIMEOUT_MS))
          if (run !== this.fastChatRun || this.disposed || this.state.get().sessionId !== sessionId) return
          const known = this.currentModelSelection
          if (known === undefined) {
            this.fastChatAttempted = false
            this.setState({ fastChatState: 'idle' })
            return
          }
          if (!sameModelSelection(known, requestedSelection)) {
            if (this.fastChatUserChanged) {
              if (this.state.get().fastChatState !== 'paused') this.setState({ fastChatState: 'paused' })
              return
            }
            this.fastChatAttempted = false
            this.setState({ fastChatState: 'idle' })
            const stateNow = this.state.get()
            if (stateNow.phase !== 'idle' && stateNow.sessionId === sessionId && stateNow.fastChat) {
              this.ensureFastChat(sessionId)
            }
            return
          }
          const fallback = catalog && catalog.default ? normalizeModelSelection(catalog.default) : null
          const previous = known === null ? fallback : known
          if (!previous) {
            this.setState({ fastChatState: 'unavailable' })
            return
          }
          this.fastChatBaseline = previous
          const model = findCatalogModel(catalog, previous)
          const target = chooseFastChatSelection(previous, catalog)
          if (!target) {
            const reasoning = model && model.reasoning
            const currentId = previous.reasoningEffort ?? (reasoning ? reasoning.defaultEffort : undefined)
            const knownEffort = Boolean(reasoning && Array.isArray(reasoning.efforts) && currentId !== undefined
              && reasoning.efforts.some(effort => effort && effort.id === currentId))
            this.setState({ fastChatState: knownEffort ? 'applied' : 'unavailable' })
            return
          }
          this.fastChatExpected = target
          unwrapRemote(await withTimeout(this.modelApi.selectModel({ sessionId, ...target }), FAST_CHAT_TIMEOUT_MS))
          if (run !== this.fastChatRun || this.disposed || this.state.get().sessionId !== sessionId) {
            if (this.fastChatRestorePending || this.fastChatPendingEnsure) return
            const stateNow = this.state.get()
            if (this.disposed || (stateNow.phase !== 'idle' && stateNow.sessionId !== sessionId)) return
            if (this.fastChatAttempted && stateNow.phase !== 'idle' && stateNow.fastChat) return
            const latest = this.currentModelSelection
            const desired = latest !== undefined && latest !== null && !sameModelSelection(latest, target)
              ? latest : previous
            try { await withTimeout(this.modelApi.selectModel({ sessionId, ...desired }), FAST_CHAT_TIMEOUT_MS) } catch (_error) { /* best effort */ }
            return
          }
          if (this.fastChatExpected && sameModelSelection(this.fastChatExpected, target)) {
            this.fastChatExpected = null
          }
          const latest = this.currentModelSelection
          const diverged = latest !== undefined && latest !== null
            && !sameModelSelection(latest, target) && !sameModelSelection(latest, previous)
          if (this.fastChatUserChanged || diverged) {
            const desired = latest !== undefined && latest !== null && !sameModelSelection(latest, target)
              ? latest
              : null
            if (desired && this.modelApi) {
              try { await withTimeout(this.modelApi.selectModel({ sessionId, ...desired }), FAST_CHAT_TIMEOUT_MS) } catch (_error) { /* best effort */ }
            }
            this.fastChatApplied = target
            this.fastChatPrevious = previous
            this.fastChatSessionId = sessionId
            this.fastChatBaseline = desired || target
            this.fastChatAppliedObserved = false
            this.fastChatUserChanged = true
            this.setState({ fastChatState: 'paused' })
            return
          }
          this.fastChatApplied = target
          this.fastChatPrevious = previous
          this.fastChatSessionId = sessionId
          this.fastChatUserChanged = false
          this.fastChatAppliedObserved = false
          this.fastChatBaseline = target
          this.setState({ fastChatState: 'applied' })
        } catch (_error) {
          if (run !== this.fastChatRun || this.disposed) return
          const expected = this.fastChatExpected
          const previous = this.fastChatBaseline
          const latest = this.currentModelSelection
          if (expected && latest !== undefined && latest !== null
            && sameModelSelection(latest, expected) && !this.fastChatUserChanged) {
            this.fastChatExpected = null
            if (previous) {
              this.fastChatApplied = expected
              this.fastChatPrevious = previous
              this.fastChatSessionId = sessionId
              this.fastChatBaseline = expected
              this.fastChatAppliedObserved = true
              this.setState({ fastChatState: 'applied' })
              return
            }
          }
          if (this.fastChatUserChanged) {
            this.fastChatExpected = null
            this.setState({ fastChatState: 'paused' })
            if (expected && this.modelApi) {
              const desired = latest !== undefined && latest !== null && !sameModelSelection(latest, expected)
                ? latest : previous
              if (desired) {
                try { await withTimeout(this.modelApi.selectModel({ sessionId, ...desired }), FAST_CHAT_TIMEOUT_MS) } catch (_error) { /* best effort */ }
              }
            }
            return
          }
          // Keep the expected target/baseline: a late echo is still our own selection and
          // hang-up can restore the previous selection even though the RPC failed.
          this.setState({ fastChatState: 'error' })
        }
      }

      restoreFastChat() {
        if (this.fastChatRestorePending) return
        this.fastChatRun += 1
        this.fastChatRestoreRun += 1
        if (this.fastChatRestoreTimer) {
          clearTimeout(this.fastChatRestoreTimer)
          this.fastChatRestoreTimer = null
        }
        this.fastChatAttempted = false
        const applied = this.fastChatApplied ?? this.fastChatExpected
        const previous = this.fastChatPrevious ?? this.fastChatBaseline
        const sessionId = this.fastChatSessionId
        const userChanged = this.fastChatUserChanged
        const appliedObserved = this.fastChatAppliedObserved
        this.fastChatApplied = null
        this.fastChatPrevious = null
        this.fastChatSessionId = null
        this.fastChatUserChanged = false
        this.fastChatAppliedObserved = false
        this.fastChatBaseline = undefined
        this.fastChatExpected = null
        if (this.state.get().fastChatState !== 'idle') this.setState({ fastChatState: 'idle' })
        if (!applied || !previous || !sessionId || !this.modelApi) return
        const current = this.currentModelSelection
        const atApplied = current !== undefined && current !== null && sameModelSelection(current, applied)
        if (userChanged && !atApplied) return
        if (!atApplied && current !== undefined && current !== null
          && !sameModelSelection(current, applied)
          && !(appliedObserved === false && sameModelSelection(current, previous))) return
        const restoreRun = this.fastChatRestoreRun
        this.fastChatRestorePending = { sessionId, previous, applied, restoreRun }
        void this.performFastChatRestore(sessionId, previous, restoreRun, 0)
      }

      settleFastChatRestore(restoreRun) {
        if (!this.fastChatRestorePending || this.fastChatRestorePending.restoreRun !== restoreRun) return
        this.fastChatRestorePending = null
        const queued = this.fastChatPendingEnsure
        this.fastChatPendingEnsure = null
        if (!queued || this.fastChatUserChanged) return
        const state = this.state.get()
        if (state.phase !== 'idle' && state.sessionId === queued && state.fastChat
          && !this.fastChatApplied && !this.fastChatRestorePending) {
          this.fastChatAttempted = false
          this.ensureFastChat(queued)
        }
      }

      async performFastChatRestore(sessionId, selection, restoreRun, attempt) {
        if (!this.modelApi || this.disposed) {
          this.settleFastChatRestore(restoreRun)
          return
        }
        const pending = this.fastChatRestorePending
        if (!pending || pending.restoreRun !== restoreRun) return
        if (attempt > 0) {
          const current = this.currentModelSelection
          const userMoved = current !== undefined && current !== null
            && !sameModelSelection(current, pending.previous)
            && !(pending.applied && sameModelSelection(current, pending.applied))
          if (userMoved) {
            this.fastChatUserChanged = true
            this.settleFastChatRestore(restoreRun)
            return
          }
        }
        try {
          unwrapRemote(await withTimeout(this.modelApi.selectModel({ sessionId, ...selection }), FAST_CHAT_TIMEOUT_MS))
          if (this.fastChatRestorePending && this.fastChatRestorePending.restoreRun === restoreRun) {
            const current = this.currentModelSelection
            const userMoved = current !== undefined && current !== null
              && !sameModelSelection(current, pending.previous)
              && !(pending.applied && sameModelSelection(current, pending.applied))
            if (userMoved) this.fastChatUserChanged = true
            else this.currentModelSelection = normalizeModelSelection(selection)
            this.settleFastChatRestore(restoreRun)
          }
        } catch (_error) {
          if (this.disposed) {
            this.settleFastChatRestore(restoreRun)
            return
          }
          if (restoreRun !== this.fastChatRestoreRun) return
          if (attempt >= 2) {
            this.settleFastChatRestore(restoreRun)
            return
          }
          this.fastChatRestoreTimer = setTimeout(() => {
            this.fastChatRestoreTimer = null
            void this.performFastChatRestore(sessionId, selection, restoreRun, attempt + 1)
          }, FAST_CHAT_RESTORE_RETRY_MS)
        }
      }

      isComposerBlocked() {
        const current = this.state.get()
        if (!this.composerBlocks || current.sessionId === null) return false
        try {
          return this.composerBlocks.storeFor(current.sessionId).getSnapshot() !== undefined
        } catch (_error) {
          return false
        }
      }

      canAutoSend({ captured, current, canSend, status, text, removed }) {
        if (!captured || !current) return false
        if (removed === true) return false
        if (captured.phase !== 'plain' || current.phase !== 'plain') return false
        if (captured.draft !== '' || current.draft !== '') return false
        if (current.draftRev !== captured.draftRev) return false
        if (!Array.isArray(current.attachmentIds) || current.attachmentIds.length !== 0) return false
        if (!Array.isArray(current.queue) || current.queue.length !== 0) return false
        if (canSend !== true) return false
        if (!status || status.running !== false || status.pendingInteraction !== undefined) return false
        if (this.isComposerBlocked()) return false
        if (typeof text !== 'string' || /^\s*\//.test(text)) return false
        return true
      }

      setTranscriptHandler(handler) {
        this.transcriptHandler = typeof handler === 'function' ? handler : null
      }

      resumeHandsFree() {
        const current = this.state.get()
        if (this.disposed || !current.handsFree || current.phase !== 'ready' || !current.limitsLoaded
          || current.sessionId === null || current.pendingTranscript || this.listener) return
        this.beginListening()
      }

      retryListening() {
        this.emptyAutoTurns = 0
        this.resumeHandsFree()
      }

      beginListening() {
        const current = this.state.get()
        if (this.disposed || !current.handsFree || current.phase !== 'ready' || !current.limitsLoaded
          || current.sessionId === null || current.pendingTranscript || this.listener) return
        const context = this.ensureAudioContext()
        if (!context) {
          this.setState({ error: { key: 'error.audioUnavailable' }, notice: null })
          return
        }
        const run = ++this.listenRun
        const sessionId = current.sessionId
        this.setState({ phase: 'requesting', error: null, notice: null })
        const listener = new HandsFreeListener({
          audioContext: context,
          maxDurationSeconds: Math.min(this.maxDurationSeconds, VAD_MAX_UTTERANCE_SECONDS),
          noiseState: this.noiseState,
          onSpeechStart: () => {
            if (run !== this.listenRun || this.listener !== listener) return
            const state = this.state.get()
            if (state.phase === 'listening' && state.sessionId === sessionId) {
              this.setState({ phase: 'recording', error: null, notice: null })
            }
          },
          onSpeechCancelled: () => {
            if (run !== this.listenRun || this.listener !== listener) return
            const state = this.state.get()
            if (state.phase === 'recording' && state.sessionId === sessionId) this.setState({ phase: 'listening' })
          },
          onUtterance: (samples, sampleRate, reason) => {
            if (run !== this.listenRun || this.listener !== listener) return
            this.listener = null
            this.listenRun += 1
            try { listener.dispose() } catch (_error) { /* already released */ }
            void this.transcribeUtterance(samples, sampleRate, sessionId, reason !== 'manual')
          },
          onError: (failure) => {
            if (run !== this.listenRun || this.listener !== listener) return
            this.listener = null
            this.listenRun += 1
            try { listener.dispose() } catch (_error) { /* already released */ }
            this.setState({ phase: 'ready', error: recordingFailure(failure), notice: null })
          },
        })
        this.listener = listener
        listener.start().then(async () => {
          if (run !== this.listenRun || this.listener !== listener) return
          await listener.waitUntilReady()
          if (run !== this.listenRun || this.listener !== listener) return
          if (this.state.get().phase !== 'requesting') return
          this.setState({ phase: 'listening' })
        }).catch((failure) => {
          if (run !== this.listenRun || this.listener !== listener) return
          this.listener = null
          this.listenRun += 1
          try { listener.dispose() } catch (_error) { /* already released */ }
          this.setState({ phase: 'ready', error: recordingFailure(failure), notice: null })
        })
      }

      cancelListening() {
        this.listenRun += 1
        const listener = this.listener
        this.listener = null
        const hadListener = listener !== null
        if (listener) {
          try { listener.dispose() } catch (_error) { /* already released */ }
        }
        const current = this.state.get()
        if (current.phase === 'listening' || current.phase === 'requesting'
          || (current.phase === 'recording' && hadListener)) {
          this.setState({ phase: 'ready', awaitingTurn: null, pendingSubmission: null, error: null, notice: null, bargeArmed: false })
        } else if ((current.phase === 'speaking' || current.phase === 'thinking') && current.bargeArmed) {
          this.setState({ bargeArmed: false })
        }
      }

      beginBargeIn(sessionId) {
        const current = this.state.get()
        if (this.disposed || !current.handsFree
          || (current.phase !== 'speaking' && current.phase !== 'thinking')
          || current.sessionId !== sessionId || this.listener) return
        if (current.phase === 'thinking' && !this.thinkingBargeAllowed) return
        if (!this.noiseState || !Number.isFinite(this.noiseState.value) || this.noiseState.value < 0) return
        const context = this.ensureAudioContext()
        if (!context) return
        const run = ++this.listenRun
        let listener
        let interruptedReading = false
        let interruptedThinking = false
        const drop = () => {
          if (this.listener !== listener) return
          this.listener = null
          this.listenRun += 1
          try { listener.dispose() } catch (_error) { /* already released */ }
          if (this.state.get().bargeArmed) this.setState({ bargeArmed: false })
        }
        listener = new HandsFreeListener({
          audioContext: context,
          maxDurationSeconds: Math.min(this.maxDurationSeconds, VAD_MAX_UTTERANCE_SECONDS),
          noiseState: this.noiseState,
          bargeIn: true,
          bargeSensitive: current.bargeSensitive,
          onSpeechStart: () => {
            if (run !== this.listenRun || this.listener !== listener) return
            const state = this.state.get()
            if (state.sessionId !== sessionId) return
            if (state.phase === 'speaking') {
              interruptedReading = true
              this.handleBargeIn(sessionId)
            } else if (state.phase === 'thinking') {
              if (!this.thinkingBargeAllowed) return
              interruptedThinking = true
              this.handleThinkingBargeIn(sessionId)
            } else if (state.phase === 'listening') {
              interruptedReading = false
              interruptedThinking = false
              this.setState({ phase: 'recording', error: null, notice: null })
            }
          },
          onSpeechCancelled: () => {
            if (run !== this.listenRun || this.listener !== listener) return
            const state = this.state.get()
            if (state.phase === 'recording' && state.sessionId === sessionId) {
              listener.promote()
              const wasReading = interruptedReading
              const wasThinking = interruptedThinking
              interruptedReading = false
              interruptedThinking = false
              this.setState({
                phase: 'listening',
                bargeArmed: false,
                ...(wasReading
                  ? { notice: 'notice.replyStopped' }
                  : wasThinking ? { notice: 'notice.thinkingStopped' } : {}),
              })
            }
          },
          onUtterance: (samples, sampleRate, reason) => {
            if (run !== this.listenRun || this.listener !== listener) return
            this.listener = null
            this.listenRun += 1
            try { listener.dispose() } catch (_error) { /* already released */ }
            void this.transcribeUtterance(samples, sampleRate, sessionId, reason !== 'manual')
          },
          onError: (failure) => {
            if (run !== this.listenRun || this.listener !== listener) return
            const state = this.state.get()
            drop()
            if ((state.phase === 'speaking' || state.phase === 'thinking') && listener.bargeIn) return
            this.setState({ phase: 'ready', error: recordingFailure(failure), notice: null })
          },
        })
        this.listener = listener
        listener.start().then(() => {
          if (run !== this.listenRun || this.listener !== listener) return
          const state = this.state.get()
          if ((state.phase === 'speaking' || state.phase === 'thinking') && state.sessionId === sessionId) {
            this.setState({ bargeArmed: true })
          }
        }).catch(() => {
          if (run !== this.listenRun || this.listener !== listener) return
          drop()
        })
      }

      handleBargeIn(sessionId) {
        const current = this.state.get()
        if (current.phase !== 'speaking' || current.sessionId !== sessionId) return
        this.readRun += 1
        const abort = this.readAbort
        this.readAbort = null
        if (abort) abort.abort()
        if (this.player) { this.player.stop(); this.player = null }
        this.setState({ phase: 'recording', awaitingTurn: null, pendingSubmission: null, error: null, notice: null, bargeArmed: false })
      }

      setThinkingBargeAllowed(value) {
        const allowed = Boolean(value)
        this.thinkingBargeAllowed = allowed
        if (!allowed && this.state.get().phase === 'thinking') this.disposeBargeInListener()
      }

      setThinkingBargeGuard(guard) {
        this.thinkingBargeGuard = typeof guard === 'function' ? guard : null
      }

      armThinkingBargeIn() {
        const current = this.state.get()
        if (this.disposed || !this.thinkingBargeAllowed || !current.handsFree
          || current.phase !== 'thinking' || current.sessionId === null) return
        if (this.listener) return
        this.beginBargeIn(current.sessionId)
      }

      handleThinkingBargeIn(sessionId) {
        const current = this.state.get()
        if (current.phase !== 'thinking' || current.sessionId !== sessionId || !current.handsFree) return
        if (!this.thinkingBargeAllowed) return
        if (this.thinkingBargeGuard && !this.thinkingBargeGuard()) {
          this.disposeBargeInListener()
          return
        }
        this.turnAbort = null
        this.emptyAutoTurns = 0
        if (Number.isFinite(current.awaitingTurn)) {
          const nextFloor = current.awaitingTurn + 1
          if (this.replyFloor === null || nextFloor > this.replyFloor) this.replyFloor = nextFloor
        }
        const callRun = this.callRun
        const reportFailure = (error) => {
          if (this.callRun !== callRun) return
          const now = this.state.get()
          if (now.sessionId !== sessionId) return
          if (now.phase !== 'recording' && now.phase !== 'transcribing') return
          const detail = errorText(error)
          this.setState({ error: { key: 'error.cancelFailed', ...(detail ? { detail } : {}) }, notice: null })
        }
        this.setState({ phase: 'recording', awaitingTurn: null, pendingSubmission: null, error: null, notice: null, bargeArmed: false })
        if (this.turnCancel && sessionId !== null) {
          void Promise.resolve()
            .then(() => this.turnCancel(sessionId))
            .then((result) => {
              if (result && result.ok === false) reportFailure(result.error)
            })
            .catch((error) => { reportFailure(error) })
        }
      }

      promoteBargeListener() {
        const listener = this.listener
        if (!listener || !listener.bargeIn || !listener.active) return false
        listener.promote()
        if (this.state.get().bargeArmed) this.setState({ bargeArmed: false })
        return true
      }

      disposeBargeInListener() {
        const listener = this.listener
        if (!listener || !listener.bargeIn) return
        this.listener = null
        this.listenRun += 1
        try { listener.dispose() } catch (_error) { /* already released */ }
        if (this.state.get().bargeArmed) this.setState({ bargeArmed: false })
      }

      stopListeningUtterance() {
        const current = this.state.get()
        if (current.phase !== 'recording' || !current.handsFree) return
        this.listener?.finishNow()
      }

      discardListeningUtterance() {
        const current = this.state.get()
        if (current.phase !== 'recording' || !current.handsFree) return
        this.listener?.discardUtterance()
      }

      async transcribeUtterance(samples, sampleRate, sessionId, automatic = true) {
        const current = this.state.get()
        if (this.disposed || current.phase === 'idle' || current.sessionId !== sessionId) return
        const abort = new AbortController()
        this.turnAbort = abort
        this.setState({ phase: 'transcribing', awaitingTurn: null, pendingSubmission: null, error: null, notice: null })
        try {
          const audio = await samplesToWav(samples, sampleRate, this.maxDurationSeconds)
          const afterAudio = this.state.get()
          if (abort.signal.aborted || afterAudio.phase !== 'transcribing' || afterAudio.sessionId !== sessionId) return
          if (this.maxAudioBytes !== null && audio.byteLength > this.maxAudioBytes) {
            if (this.turnAbort === abort) this.turnAbort = null
            this.setState({ phase: 'ready', error: { key: 'error.tooLarge' } })
            return
          }
          const result = await this.voiceInput.transcribe({ audioBase64: audioBase64(audio) }, abort.signal)
          if (abort.signal.aborted) return
          const stateNow = this.state.get()
          if (stateNow.phase !== 'transcribing' || stateNow.sessionId !== sessionId) return
          const value = unwrapRemote(result)
          const text = value && typeof value.text === 'string' ? value.text : ''
          if (text.trim() === '') {
            if (this.turnAbort === abort) this.turnAbort = null
            if (automatic && this.state.get().handsFree) {
              this.emptyAutoTurns += 1
              if (this.emptyAutoTurns < VAD_MAX_EMPTY_TURNS) {
                this.setState({ phase: 'ready', awaitingTurn: null, pendingSubmission: null, error: null, notice: null })
                this.resumeHandsFree()
                return
              }
            }
            this.setState({ phase: 'ready', error: { key: 'error.emptyTranscript' } })
            return
          }
          this.emptyAutoTurns = 0
          if (this.turnAbort === abort) this.turnAbort = null
          const handler = this.transcriptHandler
          let placed = false
          if (handler) {
            try { placed = Boolean(handler(text)) } catch (_failure) { placed = false }
          }
          if (!placed) {
            const latest = this.state.get()
            if (latest.phase === 'idle' || latest.sessionId !== sessionId) return
            if (latest.phase === 'transcribing') {
              this.setState({
                phase: 'ready',
                awaitingTurn: null,
                pendingSubmission: null,
                pendingTranscript: text,
                error: null,
                notice: 'notice.insertConflict',
              })
            }
          }
        } catch (failure) {
          if (abort.signal.aborted) return
          if (this.turnAbort === abort) this.turnAbort = null
          if (this.state.get().phase === 'transcribing') this.setState({ phase: 'ready', error: transcribeFailure(failure) })
        }
      }

      startTurn() {
        const current = this.state.get()
        if (this.disposed || current.handsFree || current.phase !== 'ready' || !current.limitsLoaded
          || current.sessionId === null || current.pendingTranscript) return
        const run = ++this.recordingRun
        const recorder = new MicrophoneRecorder()
        this.recording = recorder
        const abort = new AbortController()
        this.turnAbort = abort
        let active = true
        this.setState({ phase: 'requesting', error: null, notice: null })
        recorder.start((failure) => {
          if (!active || run !== this.recordingRun) return
          active = false
          this.recording = null
          this.turnAbort = null
          this.recordingRun += 1
          void recorder.dispose().catch(() => undefined)
          this.setState({ phase: 'ready', error: recordingFailure(failure) })
        }).then(() => {
          if (!active || run !== this.recordingRun) return
          if (this.state.get().phase !== 'requesting') return
          this.setState({ phase: 'recording' })
        }).catch((failure) => {
          if (!active || run !== this.recordingRun) return
          active = false
          this.recording = null
          if (this.turnAbort === abort) this.turnAbort = null
          void recorder.dispose().catch(() => undefined)
          this.setState({ phase: 'ready', error: recordingFailure(failure) })
        })
      }

      cancelRecording() {
        const current = this.state.get()
        if (current.phase !== 'recording' && current.phase !== 'requesting') return
        this.recordingRun += 1
        const recording = this.recording
        this.recording = null
        this.turnAbort?.abort()
        this.turnAbort = null
        if (recording) void recording.dispose().catch(() => undefined)
        this.setState({ phase: 'ready', error: null, notice: null })
      }

      async stopTurn() {
        const current = this.state.get()
        if (current.handsFree || current.phase !== 'recording' || current.sessionId === null) return null
        const run = this.recordingRun
        const sessionId = current.sessionId
        const recorder = this.recording
        const abort = this.turnAbort
        if (!recorder || !abort) return null
        this.setState({ phase: 'transcribing', error: null, notice: null })
        let audio
        try {
          audio = await recorder.stop(this.maxDurationSeconds)
        } catch (failure) {
          if (run !== this.recordingRun) return null
          if (this.recording === recorder) this.recording = null
          if (this.turnAbort === abort) this.turnAbort = null
          if (failure && failure.kind === 'cancelled') return null
          this.setState({ phase: 'ready', error: recordingFailure(failure) })
          return null
        }
        if (run !== this.recordingRun) return null
        if (this.recording === recorder) this.recording = null
        if (this.maxAudioBytes !== null && audio.byteLength > this.maxAudioBytes) {
          if (this.turnAbort === abort) this.turnAbort = null
          this.setState({ phase: 'ready', error: { key: 'error.tooLarge' } })
          return null
        }
        try {
          const result = await this.voiceInput.transcribe({ audioBase64: audioBase64(audio) }, abort.signal)
          if (run !== this.recordingRun) return null
          const value = unwrapRemote(result)
          const text = value && typeof value.text === 'string' ? value.text : ''
          if (text.trim() === '') {
            if (this.turnAbort === abort) this.turnAbort = null
            this.setState({ phase: 'ready', error: { key: 'error.emptyTranscript' } })
            return null
          }
          if (this.state.get().phase === 'idle' || this.state.get().sessionId !== sessionId) return null
          return text
        } catch (failure) {
          if (run !== this.recordingRun) return null
          if (this.turnAbort === abort) this.turnAbort = null
          if (abort.signal.aborted) return null
          this.setState({ phase: 'ready', error: transcribeFailure(failure) })
          return null
        }
      }

      markThinking(baselineTurn, submittedText) {
        const current = this.state.get()
        if (current.phase === 'idle' || current.sessionId === null) return
        this.turnAbort = null
        const baseline = Number.isFinite(baselineTurn) ? baselineTurn : null
        let awaitingTurn = baseline
        let clamped = false
        if (this.replyFloor !== null && (awaitingTurn === null || awaitingTurn < this.replyFloor)) {
          awaitingTurn = this.replyFloor
          clamped = true
        }
        this.awaitingTurnClamped = clamped
        this.setState({
          phase: 'thinking',
          awaitingTurn,
          pendingSubmission: typeof submittedText === 'string' ? submittedText : null,
          error: null,
          notice: null,
          pendingTranscript: null,
        })
      }

      markReady(noticeKey) {
        const current = this.state.get()
        if (current.phase === 'idle') return
        this.turnAbort = null
        this.disposeBargeInListener()
        this.setState({
          phase: 'ready',
          awaitingTurn: null,
          pendingTranscript: null,
          pendingSubmission: null,
          error: null,
          notice: noticeKey || null,
        })
      }

      setPendingTranscript(text) {
        if (this.state.get().phase === 'idle') return
        this.turnAbort = null
        this.disposeBargeInListener()
        this.setState({
          phase: 'ready',
          awaitingTurn: null,
          pendingTranscript: text,
          pendingSubmission: null,
          error: null,
          notice: 'notice.insertConflict',
        })
      }

      clearPending(noticeKey) {
        if (this.state.get().phase === 'idle') return
        this.setState({ pendingTranscript: null, notice: noticeKey || null })
      }

      setNotice(noticeKey) {
        if (this.state.get().phase === 'idle') return
        this.setState({ notice: noticeKey || null })
      }

      cancelWaiting() {
        const current = this.state.get()
        if (current.phase !== 'thinking') return
        this.turnAbort = null
        this.disposeBargeInListener()
        this.emptyAutoTurns = 0
        if (Number.isFinite(current.awaitingTurn)) {
          const nextFloor = current.awaitingTurn + 1
          if (this.replyFloor === null || nextFloor > this.replyFloor) this.replyFloor = nextFloor
        }
        const callRun = this.callRun
        const sessionId = current.sessionId
        const resume = () => {
          if (this.callRun !== callRun) return
          const now = this.state.get()
          if (now.phase !== 'ready' || now.sessionId !== sessionId) return
          this.resumeHandsFree()
        }
        const reportFailure = (error) => {
          if (this.callRun !== callRun) return
          const now = this.state.get()
          if (now.phase !== 'ready' || now.sessionId !== sessionId) return
          const detail = errorText(error)
          this.setState({ error: { key: 'error.cancelFailed', ...(detail ? { detail } : {}) }, notice: null })
        }
        this.setState({
          phase: 'ready',
          awaitingTurn: null,
          pendingSubmission: null,
          error: null,
          notice: null,
          bargeArmed: false,
        })
        if (!this.turnCancel || sessionId === null) {
          resume()
          return
        }
        void Promise.resolve()
          .then(() => this.turnCancel(sessionId))
          .then((result) => {
            if (result && result.ok === false) {
              reportFailure(result.error)
              return
            }
            resume()
          })
          .catch((error) => {
            reportFailure(error)
          })
      }

      failWaiting(errorKey) {
        if (this.state.get().phase !== 'thinking') return
        this.disposeBargeInListener()
        this.setState({
          phase: 'ready',
          awaitingTurn: null,
          pendingSubmission: null,
          error: { key: errorKey },
          notice: null,
        })
      }

      requestFocus(target) {
        this.focusSeq += 1
        this.setState({ focusRequest: { target, seq: this.focusSeq } })
      }

      consumeFocus(seq) {
        const current = this.state.get()
        if (current.focusRequest && current.focusRequest.seq === seq) {
          this.setState({ focusRequest: null })
        }
      }

      interruptSpeech() {
        const current = this.state.get()
        if (current.phase !== 'speaking') return
        this.readRun += 1
        const abort = this.readAbort
        this.readAbort = null
        if (abort) abort.abort()
        if (this.player) { this.player.stop(); this.player = null }
        if (current.handsFree && this.promoteBargeListener()) {
          this.setState({ phase: 'listening', awaitingTurn: null, pendingSubmission: null, error: null, notice: null, bargeArmed: false })
          return
        }
        this.disposeBargeInListener()
        this.setState({ phase: 'ready', awaitingTurn: null, pendingSubmission: null, error: null, notice: null, bargeArmed: false })
        this.resumeHandsFree()
      }

      onReply(turn, messageId) {
        const current = this.state.get()
        if (current.phase !== 'thinking' || current.sessionId === null) return
        if (current.awaitingTurn !== null && Number.isFinite(turn)) {
          if (turn < current.awaitingTurn) return
          // A closing-less completion at the high-water mark is the interrupted turn;
          // a completion with a closing message may be the real next reply if the
          // interrupted prompt never consumed a turn number.
          if (turn === current.awaitingTurn && (!messageId || !this.awaitingTurnClamped)) return
        }
        this.turnAbort = null
        if (!current.autoRead || !messageId) {
          this.disposeBargeInListener()
          this.setState({
            phase: 'ready',
            awaitingTurn: null,
            pendingSubmission: null,
            notice: current.autoRead ? 'notice.noText' : null,
          })
          this.resumeHandsFree()
          return
        }
        void this.readMessage(current.sessionId, messageId)
      }

      async readMessage(sessionId, messageId) {
        const current = this.state.get()
        if (current.phase === 'idle' || current.sessionId !== sessionId) return
        this.readRun += 1
        const run = this.readRun
        const previousAbort = this.readAbort
        this.readAbort = new AbortController()
        const abort = this.readAbort
        if (previousAbort) previousAbort.abort()
        if (this.player) { this.player.stop(); this.player = null }
        this.setState({ phase: 'speaking', awaitingTurn: null, pendingSubmission: null, error: null, notice: null })
        this.beginBargeIn(sessionId)
        const finish = (patch) => {
          if (run !== this.readRun) return
          if (this.player) { this.player.stop(); this.player = null }
          this.readAbort = null
          if (patch.phase === 'ready' && !patch.error && !patch.notice
            && this.state.get().handsFree && this.state.get().phase === 'speaking' && this.promoteBargeListener()) {
            this.setState({ ...patch, phase: 'listening', bargeArmed: false })
            return
          }
          this.disposeBargeInListener()
          this.setState({ ...patch, bargeArmed: false })
          if (patch.phase === 'ready' && !patch.error) this.resumeHandsFree()
        }
        try {
          const context = this.ensureAudioContext()
          if (!context) {
            finish({ phase: 'ready', error: { key: 'error.audioUnavailable' } })
            return
          }
          if (context.state === 'suspended') {
            let timer = null
            try {
              await Promise.race([
                Promise.resolve().then(() => context.resume()),
                new Promise((resolve) => { timer = setTimeout(resolve, VAD_CONTEXT_RESUME_TIMEOUT_MS) }),
              ])
            } catch (_error) {
              /* checked below */
            } finally {
              clearTimeout(timer)
            }
          }
          if (context.state !== 'running') {
            finish({ phase: 'ready', error: { key: 'error.audioUnavailable' } })
            return
          }
          if (abort.signal.aborted) return
          const plan = unwrapRemote(await this.readAloud.plan({ sessionId, messageId }, abort.signal))
          if (run !== this.readRun) return
          if (!plan || !Array.isArray(plan.segments) || plan.segments.length === 0) {
            finish({ phase: 'ready', notice: 'notice.noText' })
            return
          }
          const player = createPcmPlayer(context)
          this.player = player
          for (const segment of plan.segments) {
            await waitForBuffer(player, Number.isFinite(plan.dispatchBelowMs) ? plan.dispatchBelowMs : 0, abort.signal)
            if (run !== this.readRun || abort.signal.aborted) return
            const stream = this.readAloud.synthesize({
              sessionId,
              messageId,
              seq: plan.seq,
              voice: plan.voice,
              start: segment.start,
              end: segment.end,
            }, abort.signal)
            for await (const frame of stream) {
              if (run !== this.readRun || abort.signal.aborted) break
              if (frame && typeof frame.pcm === 'string') player.enqueue(frame.pcm, plan.sampleRate)
            }
            if (run !== this.readRun || abort.signal.aborted) return
          }
          await waitForBuffer(player, 0, abort.signal)
          if (run !== this.readRun || abort.signal.aborted) return
          finish({ phase: 'ready' })
        } catch (failure) {
          if (run !== this.readRun || abort.signal.aborted) return
          finish({ phase: 'ready', error: readFailure(failure) })
        }
      }
    }

    function PhoneIcon({ size = 18 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: 'M6.6 3.8 9 3l2.1 4.3-1.9 1.6a12.7 12.7 0 0 0 5.9 5.9l1.6-1.9L21 15l-.8 2.4A2.4 2.4 0 0 1 17.7 19C10.6 18.6 5.4 13.4 5 6.3a2.4 2.4 0 0 1 1.6-2.5Z' }))
    }

    function MicIcon({ size = 16 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('rect', { x: 9, y: 3, width: 6, height: 11, rx: 3 }), h('path', { d: 'M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7' }))
    }

    function StopIcon({ size = 14 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true,
      }, h('rect', { x: 5, y: 5, width: 14, height: 14, rx: 3 }))
    }

    function buttonStyle(kind) {
      const base = {
        appearance: 'none',
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        color: 'var(--dsw-alias-label-primary)',
        borderRadius: 999,
        minHeight: 32,
        padding: '0 12px',
        fontSize: 12,
        lineHeight: 1.2,
        fontFamily: 'inherit',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        whiteSpace: 'nowrap',
        flexShrink: 0,
      }
      if (kind === 'danger') return { ...base, color: 'var(--dsw-alias-state-error-primary)' }
      if (kind === 'primary') return { ...base, borderColor: 'var(--dsw-alias-brand-primary)', color: 'var(--dsw-alias-brand-primary)' }
      return base
    }

    const callButtonBase = {
      appearance: 'none',
      width: 32,
      height: 32,
      border: 'none',
      borderRadius: 999,
      background: 'transparent',
      color: 'var(--dsw-alias-label-secondary)',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      flexShrink: 0,
      padding: 0,
    }

    function VoiceCallButton({ sessionId, inputActions, voiceController, t }) {
      const state = useStore(voiceController.state)
      const buttonRef = React.useRef(null)
      React.useEffect(() => {
        const request = state.focusRequest
        if (request && request.target === 'call' && buttonRef.current) {
          buttonRef.current.focus()
          voiceController.consumeFocus(request.seq)
        }
      }, [state.focusRequest, voiceController])
      if (!sessionId) return null
      const active = state.phase !== 'idle' && state.sessionId === sessionId
      const label = active ? t('call.hangUp') : t('call.start')
      return h('button', {
        type: 'button',
        ref: buttonRef,
        'data-voice-chat-call': active ? 'active' : 'idle',
        'aria-label': label,
        title: label,
        style: {
          ...callButtonBase,
          color: active ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-label-secondary)',
        },
        onClick: (event) => {
          const keyboard = Boolean(event && event.detail === 0)
          const pending = state.pendingTranscript
          if (active && pending) {
            const inserted = inputActions
              ? inputActions.insertText(pending, inputActions.captureInsertion())
              : false
            if (!inserted) {
              voiceController.setNotice('notice.hangUpBlocked')
              return
            }
          }
          voiceController.toggleCall(sessionId)
          if (keyboard && !active) voiceController.requestFocus(state.handsFree ? 'bar' : 'talk')
        },
      }, h(PhoneIcon, { size: 18 }))
    }

    function VoiceCallBar(props) {
      const { sessionId, voiceController } = props
      const state = useStore(voiceController.state)
      React.useEffect(() => {
        return () => {
          const current = voiceController.state.get()
          if (current.phase !== 'idle' && current.sessionId === sessionId) voiceController.hangUp()
        }
      }, [sessionId, voiceController])
      React.useEffect(() => {
        const current = voiceController.state.get()
        if (current.phase !== 'idle' && current.sessionId !== sessionId) voiceController.hangUp()
      }, [sessionId, state.sessionId, state.phase, voiceController])
      if (!sessionId || state.phase === 'idle' || state.sessionId !== sessionId) return null
      return h(ActiveCallBar, props)
    }

    function ActiveCallBar({ sessionId, inputActions, useInput, useChat, useSession, useProjection, useSessionStatus, useAccess, voiceController, t }) {
      const state = useStore(voiceController.state)
      const input = useInput((value) => value)
      const latestKey = useChat(latestCompletedKey)
      const removed = useSession((snapshot) => snapshot?.removed === true)
      const subagentSession = useSession((snapshot) => snapshot?.subagent != null)
      const canSelectModel = useAccess('session/selectModel')
      const canCancel = useAccess('session/cancel')
      const fastChatAllowed = !subagentSession && canSelectModel === true
      const cancelAllowed = !subagentSession && canCancel === true
      const modelSelectionValue = useProjection('modelSelection')
      const currentModelSelection = modelSelectionValue === undefined
        ? undefined
        : (modelSelectionValue && (modelSelectionValue.next ?? modelSelectionValue.lastUsed)) || null
      const currentModelKey = currentModelSelection === undefined
        ? 'unloaded'
        : currentModelSelection === null
          ? 'none'
          : `${currentModelSelection.provider}|${currentModelSelection.model}|${currentModelSelection.reasoningEffort ?? ''}`
      const canSend = useAccess('session/prompt')
      const sessionStatus = useSessionStatus((map) => (map ? map.get(sessionId) : undefined))
      const needsAttention = sessionStatus?.pendingInteraction !== undefined
      const [recordingSeconds, setRecordingSeconds] = React.useState(0)
      const inputRef = React.useRef(input)
      inputRef.current = input
      const latestKeyRef = React.useRef(latestKey)
      latestKeyRef.current = latestKey
      const statusRef = React.useRef(sessionStatus)
      statusRef.current = sessionStatus
      const cancelGuardRef = React.useRef(() => true)
      cancelGuardRef.current = () => cancelAllowed && statusRef.current?.pendingInteraction === undefined
      const handledRef = React.useRef(latestKey)
      const spanRef = React.useRef(null)
      const capturedInputRef = React.useRef(null)
      const talkRef = React.useRef(null)
      const sawNonPlainRef = React.useRef(false)
      const stopHandlerRef = React.useRef(null)
      const autoSpanRef = React.useRef(null)
      const autoCapturedRef = React.useRef(null)
      const barRef = React.useRef(null)
      const placeTranscriptRef = React.useRef(null)
      const previousPhaseRef = React.useRef(null)

      React.useEffect(() => {
        if (!latestKey) return
        if (state.phase !== 'thinking') {
          handledRef.current = latestKey
          return
        }
        if (latestKey === handledRef.current) return
        handledRef.current = latestKey
        const separator = latestKey.indexOf('|')
        const turn = Number(latestKey.slice(0, separator))
        const messageId = latestKey.slice(separator + 1)
        voiceController.onReply(Number.isFinite(turn) ? turn : null, messageId)
      }, [latestKey, state.phase, voiceController])

      React.useEffect(() => {
        const previous = previousPhaseRef.current
        previousPhaseRef.current = state.phase
        const autoCapture = state.phase === 'listening'
          || (state.handsFree && state.phase === 'recording')
        if (autoCapture && previous !== state.phase) {
          autoSpanRef.current = inputActions.captureInsertion()
          autoCapturedRef.current = inputRef.current
        }
      }, [state.phase, state.handsFree, inputActions])

      React.useEffect(() => {
        voiceController.setTranscriptHandler((text) => {
          const handler = placeTranscriptRef.current
          return handler ? handler(text, autoSpanRef.current, autoCapturedRef.current) : false
        })
        return () => { voiceController.setTranscriptHandler(null) }
      }, [voiceController])

      React.useEffect(() => {
        voiceController.setCurrentModelSelection(currentModelSelection)
      }, [currentModelKey, voiceController])

      React.useEffect(() => {
        if (state.phase === 'idle') return
        if (!state.fastChat || !fastChatAllowed) {
          voiceController.restoreFastChat()
          return
        }
        voiceController.ensureFastChat(sessionId)
      }, [state.phase, state.fastChat, fastChatAllowed, currentModelKey, sessionId, voiceController])

      React.useEffect(() => {
        voiceController.setThinkingBargeGuard(() => cancelGuardRef.current())
        return () => { voiceController.setThinkingBargeGuard(null) }
      }, [voiceController])

      React.useEffect(() => {
        const allowed = cancelAllowed && !needsAttention
        voiceController.setThinkingBargeAllowed(allowed)
        if (allowed && state.handsFree && state.phase === 'thinking') {
          voiceController.armThinkingBargeIn()
        }
      }, [state.phase, state.handsFree, cancelAllowed, needsAttention, voiceController])

      React.useEffect(() => () => {
        voiceController.setThinkingBargeAllowed(false)
      }, [voiceController])

      const providerLimit = Math.max(1, Number(voiceController.maxDurationSeconds) || DEFAULT_MAX_DURATION)
      const effectiveLimit = state.handsFree ? Math.min(providerLimit, VAD_MAX_UTTERANCE_SECONDS) : providerLimit

      React.useEffect(() => {
        const request = state.focusRequest
        if (!request) return
        if (request.target === 'talk') {
          if (state.handsFree || state.pendingTranscript) {
            if (!barRef.current) return
            barRef.current.focus()
            voiceController.consumeFocus(request.seq)
            return
          }
          if (!talkRef.current) return
          talkRef.current.focus()
          voiceController.consumeFocus(request.seq)
          return
        }
        if (request.target === 'bar' && barRef.current) {
          barRef.current.focus()
          voiceController.consumeFocus(request.seq)
        }
      }, [state.focusRequest, state.phase, state.limitsLoaded, state.handsFree, state.pendingTranscript, voiceController])

      React.useEffect(() => {
        if (state.phase !== 'thinking' || !state.pendingSubmission) {
          sawNonPlainRef.current = false
          return
        }
        if (input.phase !== 'plain') {
          sawNonPlainRef.current = true
          return
        }
        if (sawNonPlainRef.current && input.draft === state.pendingSubmission && statusRef.current?.running !== true) {
          voiceController.failWaiting('error.sendFailed')
        }
      }, [input.phase, input.draft, state.phase, state.pendingSubmission, sessionStatus?.running, voiceController])

      React.useEffect(() => {
        if (state.phase !== 'recording') {
          setRecordingSeconds(0)
          return
        }
        const limit = effectiveLimit
        const startedAt = Date.now()
        const tick = () => { setRecordingSeconds(Math.min(limit, Math.floor((Date.now() - startedAt) / 1000))) }
        tick()
        const interval = setInterval(tick, 1000)
        const auto = setTimeout(() => {
          const current = voiceController.state.get()
          if (current.phase !== 'recording') return
          if (current.handsFree) voiceController.stopListeningUtterance()
          else stopHandlerRef.current?.()
        }, limit * 1000)
        return () => {
          clearInterval(interval)
          clearTimeout(auto)
        }
      }, [state.phase, effectiveLimit, voiceController])

      const startTurn = () => {
        const current = voiceController.state.get()
        if (current.handsFree || current.phase !== 'ready' || current.pendingTranscript) return
        spanRef.current = inputActions.captureInsertion()
        capturedInputRef.current = inputRef.current
        voiceController.startTurn()
      }

      const placeTranscript = (text, span, captured) => {
        const current = voiceController.state.get()
        if (typeof text !== 'string' || current.phase === 'idle' || current.sessionId !== sessionId) return false
        const inputNow = inputRef.current
        const statusNow = statusRef.current
        const clean = voiceController.canAutoSend({
          captured,
          current: inputNow,
          canSend,
          status: statusNow,
          text,
          removed,
        })
        if (current.autoSend && clean) {
          try {
            const baseline = baselineFromKey(latestKeyRef.current)
            inputActions.setDraft(text)
            inputActions.submit()
            voiceController.markThinking(baseline, text)
          } catch (_failure) {
            voiceController.setPendingTranscript(text)
          }
          return true
        }
        try {
          const inserted = span !== null ? inputActions.insertText(text, span) : false
          if (inserted) {
            voiceController.markReady(current.autoSend ? 'notice.review' : 'notice.inserted')
          } else {
            voiceController.setPendingTranscript(text)
          }
        } catch (_failure) {
          voiceController.setPendingTranscript(text)
        }
        return true
      }
      placeTranscriptRef.current = placeTranscript

      const stopTurn = async () => {
        if (voiceController.state.get().phase !== 'recording') return
        const span = spanRef.current
        const captured = capturedInputRef.current
        const text = await voiceController.stopTurn()
        const current = voiceController.state.get()
        if (typeof text !== 'string' || current.phase !== 'transcribing' || current.sessionId !== sessionId) return
        placeTranscript(text, span, captured)
      }
      stopHandlerRef.current = stopTurn

      const insertPending = () => {
        const pending = voiceController.state.get().pendingTranscript
        if (!pending) return
        if (inputActions.insertText(pending, inputActions.captureInsertion())) {
          voiceController.clearPending('notice.inserted')
        } else {
          voiceController.setNotice('notice.insertFailed')
        }
      }

      const discardPending = () => { voiceController.clearPending(null) }
      const stopSpeaking = () => { voiceController.interruptSpeech() }
      const stopWaiting = () => { voiceController.cancelWaiting() }
      const listen = () => { voiceController.retryListening() }
      const pauseListening = () => { voiceController.cancelListening() }
      const finishListening = () => { voiceController.stopListeningUtterance() }
      const discardUtterance = () => {
        const current = voiceController.state.get()
        if (current.phase !== 'recording') return
        if (current.handsFree) voiceController.discardListeningUtterance()
        else voiceController.cancelRecording()
      }
      const restoreBarFocus = (event) => {
        if (event && event.detail === 0) voiceController.requestFocus('bar')
      }
      const hangUp = () => {
        const pending = voiceController.state.get().pendingTranscript
        if (pending) {
          const inserted = inputActions.insertText(pending, inputActions.captureInsertion())
          if (!inserted) {
            voiceController.setNotice('notice.hangUpBlocked')
            return
          }
        }
        voiceController.hangUp()
        voiceController.requestFocus('call')
      }

      const statusPhase = state.phase === 'ready' && !state.limitsLoaded
        ? 'preparing'
        : state.phase === 'recording' && state.handsFree ? 'hearing' : state.phase
      const phaseLabel = t(`state.${statusPhase}`)
      const timerLabel = state.phase === 'recording'
        ? `${formatDuration(recordingSeconds)} / ${formatDuration(effectiveLimit)}`
        : ''
      const errorMessage = state.error
        ? `${t(state.error.key)}${state.error.detail ? ` ${state.error.detail}` : ''}`
        : ''
      const noticeMessage = state.notice ? t(state.notice) : ''
      const pending = state.pendingTranscript
      const hints = []
      if (state.handsFree) {
        if (state.phase === 'requesting' || (state.phase === 'ready' && !state.limitsLoaded)) {
          hints.push(t('hint.waitForListening'))
        } else if (state.phase === 'speaking') {
          if (state.bargeArmed) hints.push(t('hint.bargeIn'))
        } else if (state.phase === 'listening' || state.phase === 'recording') {
          hints.push(t('hint.handsFree'))
        } else if (state.phase === 'ready' && state.limitsLoaded && !pending) {
          hints.push(t('hint.listeningPaused'))
        }
        if (!state.autoSend) hints.push(t('hint.autoSendOff'))
      }
      if (state.phase === 'thinking' && !needsAttention && cancelAllowed) {
        hints.push(t(state.handsFree && state.bargeArmed ? 'hint.interruptReplyVoice' : 'hint.interruptReply'))
      }
      if (state.phase !== 'idle' && state.fastChat && fastChatAllowed && (state.phase === 'thinking' || state.phase === 'ready')) {
        if (state.fastChatState === 'applied') hints.push(t('hint.fastChat'))
        else if (state.fastChatState === 'paused') hints.push(t('hint.fastChatPaused'))
        else if (state.fastChatState === 'unavailable' || state.fastChatState === 'error') hints.push(t('hint.fastChatUnavailable'))
      }
      if (!state.autoSend && state.autoRead) hints.push(t('hint.autoReadNeedsAutoSend'))
      const hintText = hints.join(' ')

      return h('div', {
        ref: barRef,
        tabIndex: -1,
        'data-voice-chat-status': statusPhase,
        role: 'region',
        'aria-label': t('call.region'),
        style: {
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          width: '100%',
          boxSizing: 'border-box',
          padding: '9px 12px',
          border: '1px solid var(--dsw-alias-border-l1)',
          borderRadius: 12,
          background: 'var(--dsw-alias-bg-layer-2)',
          color: 'var(--dsw-alias-label-primary)',
          fontSize: 13,
          lineHeight: 1.45,
        },
      },
      h('div', {
        style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
      },
      h('span', {
        'aria-hidden': true,
        style: {
          width: 8,
          height: 8,
          borderRadius: 999,
          flexShrink: 0,
          background: state.error
            ? 'var(--dsw-alias-state-error-primary)'
            : statusPhase === 'speaking' || statusPhase === 'thinking'
              ? 'var(--dsw-alias-brand-primary)'
              : statusPhase === 'recording' || statusPhase === 'requesting' || statusPhase === 'preparing' || statusPhase === 'hearing'
                ? 'var(--dsw-alias-state-warn-primary)'
                : 'var(--dsw-alias-state-success-primary)',
        },
      }),
      h('span', {
        role: 'status',
        'aria-live': 'polite',
        style: { fontWeight: 500, marginRight: 4 },
      }, phaseLabel),
      timerLabel !== '' ? h('span', {
        'aria-hidden': true,
        style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', marginRight: 4, fontVariantNumeric: 'tabular-nums' },
      }, timerLabel) : null,
      pending ? null
        : state.phase === 'ready' && state.limitsLoaded
          ? state.handsFree
            ? h('button', { type: 'button', style: buttonStyle('primary'), onClick: (event) => { listen(); restoreBarFocus(event) } }, h(MicIcon, { size: 14 }), t('action.listen'))
            : h('button', { type: 'button', ref: talkRef, style: buttonStyle('primary'), onClick: (event) => { startTurn(); restoreBarFocus(event) } }, h(MicIcon, { size: 14 }), t('action.talk'))
          : state.phase === 'listening'
            ? h('button', { type: 'button', style: buttonStyle(), onClick: (event) => { pauseListening(); restoreBarFocus(event) } }, t('action.pauseListening'))
            : state.phase === 'recording'
              ? h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' } },
                h('button', {
                  type: 'button',
                  style: buttonStyle('primary'),
                  onClick: (event) => {
                    if (state.handsFree) finishListening()
                    else stopTurn()
                    restoreBarFocus(event)
                  },
                }, h(StopIcon, { size: 12 }), t('action.stopTurn')),
                h('button', {
                  type: 'button',
                  style: buttonStyle(),
                  onClick: (event) => { discardUtterance(); restoreBarFocus(event) },
                }, t('action.discardUtterance')))
              : state.phase === 'speaking'
                ? h('button', { type: 'button', style: buttonStyle('primary'), onClick: (event) => { stopSpeaking(); restoreBarFocus(event) } }, h(StopIcon, { size: 12 }), t('action.stopSpeaking'))
                : state.phase === 'thinking' && !needsAttention && cancelAllowed
                  ? h('button', {
                    type: 'button',
                    title: t('hint.interruptReply'),
                    style: buttonStyle(),
                    onClick: (event) => { stopWaiting(); restoreBarFocus(event) },
                  }, t('action.stopWaiting'))
                  : null,
      h('span', { style: { flex: '1 1 auto' } }),
      h('button', { type: 'button', style: buttonStyle('danger'), onClick: hangUp }, t('call.hangUp'))),
      h('div', {
        role: 'group',
        'aria-label': t('call.options'),
        style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
      },
      h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 2px', minHeight: 32, fontSize: 12, color: 'var(--dsw-alias-label-secondary)', cursor: 'pointer' } },
        h('input', {
          type: 'checkbox',
          checked: state.handsFree,
          onChange: (event) => { voiceController.setOptions({ handsFree: event.target.checked }) },
        }),
        t('option.handsFree')),
      h('label', { title: t('hint.bargeSensitive'), style: { display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 2px', minHeight: 32, fontSize: 12, color: 'var(--dsw-alias-label-secondary)', cursor: 'pointer' } },
        h('input', {
          type: 'checkbox',
          checked: state.bargeSensitive,
          onChange: (event) => { voiceController.setOptions({ bargeSensitive: event.target.checked }) },
        }),
        t('option.bargeSensitive')),
      fastChatAllowed ? h('label', { title: t('hint.fastChat'), style: { display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 2px', minHeight: 32, fontSize: 12, color: 'var(--dsw-alias-label-secondary)', cursor: 'pointer' } },
        h('input', {
          type: 'checkbox',
          checked: state.fastChat,
          onChange: (event) => { voiceController.setOptions({ fastChat: event.target.checked }) },
        }),
        t('option.fastChat')) : null,
      h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 2px', minHeight: 32, fontSize: 12, color: 'var(--dsw-alias-label-secondary)', cursor: 'pointer' } },
        h('input', {
          type: 'checkbox',
          checked: state.autoSend,
          onChange: (event) => { voiceController.setOptions({ autoSend: event.target.checked }) },
        }),
        t('option.autoSend')),
      h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 2px', minHeight: 32, fontSize: 12, color: 'var(--dsw-alias-label-secondary)', cursor: 'pointer' } },
        h('input', {
          type: 'checkbox',
          checked: state.autoRead,
          onChange: (event) => { voiceController.setOptions({ autoRead: event.target.checked }) },
        }),
        t('option.autoRead'))),
      needsAttention ? h('div', { role: 'status', 'aria-live': 'polite', style: { color: 'var(--dsw-alias-state-warn-primary)', fontSize: 12 } }, t('status.needsAttention')) : null,
      errorMessage !== '' ? h('div', { role: 'alert', style: { color: 'var(--dsw-alias-state-error-primary)', fontSize: 12 } }, errorMessage) : null,
      noticeMessage !== '' ? h('div', { role: 'status', 'aria-live': 'polite', style: { color: 'var(--dsw-alias-label-secondary)', fontSize: 12 } }, noticeMessage) : null,
      hintText !== '' ? h('div', { style: { color: 'var(--dsw-alias-label-secondary)', fontSize: 12 } }, hintText) : null,
      pending ? h('div', { role: 'group', 'aria-label': t('status.pending'), style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
        h('span', { style: { flex: '1 1 100%', fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, t('status.pending')),
        h('span', {
          title: pending,
          tabIndex: 0,
          style: {
            flex: '1 1 100%', minWidth: 0, maxHeight: 120, overflowY: 'auto', whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere', padding: '6px 8px', borderRadius: 8,
            border: '1px solid var(--dsw-alias-border-l1)', background: 'var(--dsw-alias-bg-layer-1)', fontSize: 12,
          },
        }, pending),
        h('button', { type: 'button', style: buttonStyle('primary'), onClick: (event) => { insertPending(); restoreBarFocus(event) } }, t('action.insertTranscript')),
        h('button', { type: 'button', style: buttonStyle(), onClick: (event) => { discardPending(); restoreBarFocus(event) } }, t('action.discardTranscript'))) : null)
    }

    return {
      inject: ['remote', 'slots', 'locale', 'uiSession.sessionStatus', 'conversation'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-plugin-voice-chat: locale dictionaries')
        ctx.inject(['remote.speech', 'remote.readAloud', 'remote.session', 'remote.models', 'slots', 'locale', 'conversation'], (scope) => {
          const controller = new VoiceCallController({
            speech: scope.remote.speech,
            readAloud: scope.remote.readAloud,
            blocks: scope.conversation.blocks,
            modelApi: {
              catalog: () => scope.remote.models.catalog(),
              selectModel: request => scope.remote.session.selectModel(request),
            },
            turnCancel: sessionId => scope.remote.session.cancel({ sessionId }),
          })
          scope.effect(() => () => controller.dispose(), 'dsh-plugin-voice-chat: controller')
          scope.effect(() => {
            const onVisibility = () => { if (document.hidden) controller.hangUp() }
            const onPageHide = () => controller.hangUp()
            const onBlur = () => {
              const current = controller.state.get()
              if (current.phase === 'recording' && !current.handsFree) controller.cancelRecording()
            }
            document.addEventListener('visibilitychange', onVisibility)
            window.addEventListener('pagehide', onPageHide)
            window.addEventListener('blur', onBlur)
            return () => {
              document.removeEventListener('visibilitychange', onVisibility)
              window.removeEventListener('pagehide', onPageHide)
              window.removeEventListener('blur', onBlur)
            }
          }, 'dsh-plugin-voice-chat: page lifecycle')
          const injected = () => ({ voiceController: controller })
          scope.slots.inject('conversation.input.right', () => scope.slots.register({
            name: 'conversation.input.right',
            id: 'dsh-plugin-voice-chat-call',
            order: 30,
            locale: NS,
            inject: injected,
          }, VoiceCallButton))
          scope.slots.inject('conversation.input.dock', () => scope.slots.register({
            name: 'conversation.input.dock',
            id: 'dsh-plugin-voice-chat-status',
            order: 30,
            locale: NS,
            inject: injected,
          }, VoiceCallBar))
        })
      },
    }
  },
})

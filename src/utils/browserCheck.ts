/**
 * Browser information
 */
export interface BrowserInfo {
  /** Browser name */
  name: string;
  /** Browser version */
  version: string;
  /** Operating system */
  os: string;
  /** Whether device is mobile */
  isMobile: boolean;
}

/**
 * Support check result
 */
export interface SupportCheck {
  /** Whether feature is supported */
  supported: boolean;
  /** Details about support status */
  details: string;
  /** Fallback recommendation if not supported */
  fallback?: string;
}

/**
 * Full compatibility report
 */
export interface CompatibilityReport {
  /** Browser information */
  browser: BrowserInfo;
  /** Web Speech API support */
  webSpeechAPI: SupportCheck;
  /** WebSocket support */
  webSocket: SupportCheck;
  /** Media devices support */
  mediaDevices: SupportCheck;
  /** Audio context support */
  audioContext: SupportCheck;
  /** Overall compatibility */
  overallCompatible: boolean;
  /** Recommendations for improvement */
  recommendations: string[];
}

/**
 * Get browser information
 * @returns Browser info object
 */
export function getBrowserInfo(): BrowserInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      name: 'Node.js',
      version: typeof process !== 'undefined' ? process.version : 'unknown',
      os: typeof process !== 'undefined' ? process.platform : 'unknown',
      isMobile: false,
    };
  }

  const ua = navigator.userAgent;
  let name = 'Unknown';
  let version = 'unknown';

  // Detect browser
  if (ua.includes('Firefox/')) {
    name = 'Firefox';
    version = ua.match(/Firefox\/(\d+\.\d+)/)?.[1] || 'unknown';
  } else if (ua.includes('Edg/')) {
    name = 'Edge';
    version = ua.match(/Edg\/(\d+\.\d+)/)?.[1] || 'unknown';
  } else if (ua.includes('Chrome/')) {
    name = 'Chrome';
    version = ua.match(/Chrome\/(\d+\.\d+)/)?.[1] || 'unknown';
  } else if (ua.includes('Safari/') && !ua.includes('Chrome')) {
    name = 'Safari';
    version = ua.match(/Version\/(\d+\.\d+)/)?.[1] || 'unknown';
  }

  // Detect OS
  let os = 'Unknown';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac OS')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iOS') || ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

  // Detect mobile
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);

  return { name, version, os, isMobile };
}

/**
 * Check Web Speech API support
 * @returns Support check result
 */
export function checkWebSpeechAPISupport(): SupportCheck {
  if (typeof window === 'undefined') {
    return {
      supported: false,
      details: 'Web Speech API is only available in browser environments',
      fallback: 'Use Deepgram or AssemblyAI provider in Node.js',
    };
  }

  const hasSupport = !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  if (hasSupport) {
    const isWebkit = !window.SpeechRecognition && !!window.webkitSpeechRecognition;
    return {
      supported: true,
      details: isWebkit ? 'Supported via webkit prefix' : 'Fully supported',
    };
  }

  return {
    supported: false,
    details: 'Web Speech API is not supported in this browser',
    fallback: 'Use Deepgram or AssemblyAI provider instead',
  };
}

/**
 * Check WebSocket support
 * @returns Support check result
 */
export function checkWebSocketSupport(): SupportCheck {
  const hasSupport = typeof WebSocket !== 'undefined';

  if (hasSupport) {
    return {
      supported: true,
      details: 'WebSocket is fully supported',
    };
  }

  return {
    supported: false,
    details: 'WebSocket is not supported',
    fallback: 'Upgrade to a modern browser',
  };
}

/**
 * Check media devices support
 * @returns Support check result
 */
export function checkMediaDevicesSupport(): SupportCheck {
  if (typeof navigator === 'undefined') {
    return {
      supported: false,
      details: 'Navigator API is not available',
      fallback: 'Run in a browser environment',
    };
  }

  const hasGetUserMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const hasEnumerateDevices = !!(navigator.mediaDevices && navigator.mediaDevices.enumerateDevices);

  if (hasGetUserMedia && hasEnumerateDevices) {
    return {
      supported: true,
      details: 'Full media devices support',
    };
  }

  if (hasGetUserMedia) {
    return {
      supported: true,
      details: 'getUserMedia supported, enumerateDevices not available',
    };
  }

  return {
    supported: false,
    details: 'Media devices API is not supported',
    fallback: 'Use HTTPS and a modern browser',
  };
}

/**
 * Check AudioContext support
 * @returns Support check result
 */
export function checkAudioContextSupport(): SupportCheck {
  if (typeof window === 'undefined') {
    return {
      supported: false,
      details: 'AudioContext is only available in browser environments',
    };
  }

  const AudioContextClass = window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

  if (AudioContextClass) {
    // Check for AudioWorklet support
    const hasWorklet = 'audioWorklet' in AudioContext.prototype;
    return {
      supported: true,
      details: hasWorklet ? 'Full AudioContext support with AudioWorklet' : 'AudioContext supported (no AudioWorklet)',
    };
  }

  return {
    supported: false,
    details: 'AudioContext is not supported',
    fallback: 'Use a modern browser',
  };
}

/**
 * Get comprehensive compatibility report
 * @returns Full compatibility report
 */
export function getFullCompatibilityReport(): CompatibilityReport {
  const browser = getBrowserInfo();
  const webSpeechAPI = checkWebSpeechAPISupport();
  const webSocket = checkWebSocketSupport();
  const mediaDevices = checkMediaDevicesSupport();
  const audioContext = checkAudioContextSupport();

  const recommendations: string[] = [];

  if (!webSpeechAPI.supported) {
    recommendations.push('Consider using Chrome, Edge, or Safari for Web Speech API support');
  }

  if (!mediaDevices.supported) {
    recommendations.push('Ensure HTTPS is enabled and grant microphone permissions');
  }

  if (!audioContext.supported) {
    recommendations.push('Update to a modern browser for audio processing support');
  }

  // Overall compatibility requires at least one transcription method
  const overallCompatible = (webSpeechAPI.supported || webSocket.supported) && mediaDevices.supported;

  if (browser.isMobile) {
    recommendations.push('Mobile support may vary; consider testing on desktop for best results');
  }

  return {
    browser,
    webSpeechAPI,
    webSocket,
    mediaDevices,
    audioContext,
    overallCompatible,
    recommendations,
  };
}

import type { TranscriptionConfig, AudioConfig, SessionConfig } from '../types';
import { TranscriptionProvider, AudioEncoding } from '../types';

/**
 * Validation error details
 */
export interface ValidationError {
  /** Field that failed validation */
  field: string;
  /** Error message */
  message: string;
  /** Error code */
  code: string;
}

/**
 * Validation warning details
 */
export interface ValidationWarning {
  /** Field with warning */
  field: string;
  /** Warning message */
  message: string;
}

/**
 * Result of validation
 */
export interface ValidationResult {
  /** Whether validation passed */
  valid: boolean;
  /** List of errors */
  errors: ValidationError[];
  /** List of warnings */
  warnings?: ValidationWarning[];
}

/**
 * Validate transcription configuration
 * @param config - Configuration to validate
 * @returns Validation result
 */
export function validateTranscriptionConfig(config: TranscriptionConfig): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Check provider
  if (!config.provider) {
    errors.push({
      field: 'provider',
      message: 'Provider is required',
      code: 'REQUIRED_FIELD',
    });
  } else if (!Object.values(TranscriptionProvider).includes(config.provider)) {
    errors.push({
      field: 'provider',
      message: `Invalid provider: ${config.provider}`,
      code: 'INVALID_PROVIDER',
    });
  }

  // Check API key for cloud providers
  const cloudProviders = [TranscriptionProvider.Deepgram, TranscriptionProvider.AssemblyAI];
  if (config.provider && cloudProviders.includes(config.provider)) {
    if (!config.apiKey) {
      errors.push({
        field: 'apiKey',
        message: `API key is required for ${config.provider} provider`,
        code: 'REQUIRED_API_KEY',
      });
    } else if (config.apiKey.length < 10) {
      warnings.push({
        field: 'apiKey',
        message: 'API key seems too short',
      });
    }
  }

  // Validate language code
  if (config.language && !validateLanguageCode(config.language)) {
    errors.push({
      field: 'language',
      message: `Invalid language code: ${config.language}`,
      code: 'INVALID_LANGUAGE',
    });
  }

  // Validate audio config if provided
  if (config.audioConfig) {
    const audioValidation = validateAudioConfig(config.audioConfig);
    errors.push(...audioValidation.errors);
    if (audioValidation.warnings) {
      warnings.push(...audioValidation.warnings);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

/**
 * Validate audio configuration
 * @param config - Audio config to validate
 * @returns Validation result
 */
export function validateAudioConfig(config: AudioConfig): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Validate sample rate
  if (config.sampleRate !== undefined) {
    if (config.sampleRate < 8000 || config.sampleRate > 48000) {
      errors.push({
        field: 'audioConfig.sampleRate',
        message: 'Sample rate must be between 8000 and 48000',
        code: 'INVALID_SAMPLE_RATE',
      });
    } else if (config.sampleRate !== 16000 && config.sampleRate !== 44100 && config.sampleRate !== 48000) {
      warnings.push({
        field: 'audioConfig.sampleRate',
        message: 'Non-standard sample rate may not be supported by all providers',
      });
    }
  }

  // Validate channels
  if (config.channels !== undefined && (config.channels < 1 || config.channels > 2)) {
    errors.push({
      field: 'audioConfig.channels',
      message: 'Channels must be 1 or 2',
      code: 'INVALID_CHANNELS',
    });
  }

  // Validate bit depth
  if (config.bitDepth !== undefined && ![8, 16, 24].includes(config.bitDepth)) {
    errors.push({
      field: 'audioConfig.bitDepth',
      message: 'Bit depth must be 8, 16, or 24',
      code: 'INVALID_BIT_DEPTH',
    });
  }

  // Validate encoding
  if (config.encoding !== undefined && !Object.values(AudioEncoding).includes(config.encoding)) {
    errors.push({
      field: 'audioConfig.encoding',
      message: `Invalid encoding: ${config.encoding}`,
      code: 'INVALID_ENCODING',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

/**
 * Validate session configuration
 * @param config - Session config to validate
 * @returns Validation result
 */
export function validateSessionConfig(config: SessionConfig): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // Validate maxDuration
  if (config.maxDuration !== undefined && config.maxDuration < 0) {
    errors.push({
      field: 'maxDuration',
      message: 'Max duration must be positive',
      code: 'INVALID_MAX_DURATION',
    });
  }

  // Validate silenceTimeout
  if (config.silenceTimeout !== undefined && config.silenceTimeout < 0) {
    errors.push({
      field: 'silenceTimeout',
      message: 'Silence timeout must be positive',
      code: 'INVALID_SILENCE_TIMEOUT',
    });
  }

  // Validate VAD threshold
  if (config.vadThreshold !== undefined && (config.vadThreshold < 0 || config.vadThreshold > 1)) {
    errors.push({
      field: 'vadThreshold',
      message: 'VAD threshold must be between 0 and 1',
      code: 'INVALID_VAD_THRESHOLD',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

/**
 * Validate BCP-47 language code
 * @param code - Language code to validate
 * @returns True if valid
 */
export function validateLanguageCode(code: string): boolean {
  // Basic BCP-47 pattern
  const pattern = /^[a-z]{2,3}(-[A-Z]{2})?(-[A-Za-z]{4})?(-[A-Z]{2}|-[0-9]{3})?$/i;
  return pattern.test(code);
}

/**
 * Validate API key format for a provider
 * @param provider - Transcription provider
 * @param key - API key to validate
 * @returns Validation result
 */
export function validateApiKey(provider: TranscriptionProvider, key?: string): ValidationResult {
  const errors: ValidationError[] = [];

  // Web Speech API doesn't need API key
  if (provider === TranscriptionProvider.WebSpeechAPI) {
    return { valid: true, errors: [] };
  }

  if (!key) {
    errors.push({
      field: 'apiKey',
      message: `API key is required for ${provider}`,
      code: 'MISSING_API_KEY',
    });
    return { valid: false, errors };
  }

  // Provider-specific validation
  switch (provider) {
    case TranscriptionProvider.Deepgram:
      // Deepgram keys are typically 40 characters
      if (key.length < 20) {
        errors.push({
          field: 'apiKey',
          message: 'Deepgram API key appears to be too short',
          code: 'INVALID_API_KEY_FORMAT',
        });
      }
      break;

    case TranscriptionProvider.AssemblyAI:
      // AssemblyAI keys are typically 32 characters
      if (key.length < 20) {
        errors.push({
          field: 'apiKey',
          message: 'AssemblyAI API key appears to be too short',
          code: 'INVALID_API_KEY_FORMAT',
        });
      }
      break;
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

declare module 'gltf-validator' {
  export interface ValidationMessage {
    code: string;
    message: string;
    severity: 0 | 1 | 2 | 3;
    pointer?: string;
  }

  export interface ValidationResult {
    issues: {
      numErrors: number;
      numWarnings: number;
      numInfos: number;
      numHints?: number;
      messages: ValidationMessage[];
    };
  }

  export interface ValidationOptions {
    uri?: string;
    format?: 'glb' | 'gltf';
    externalResourceFunction?: (uri: string) => Promise<Uint8Array>;
    writeTimestamp?: boolean;
    maxIssues?: number;
  }

  const validator: {
    validateBytes(data: Uint8Array, options?: ValidationOptions): Promise<ValidationResult>;
  };

  export default validator;
}

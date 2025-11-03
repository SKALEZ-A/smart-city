// Frontend form type definitions
export type FormFieldType = 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'search' | 'textarea' | 'select' | 'multiselect' | 'radio' | 'checkbox' | 'switch' | 'date' | 'time' | 'datetime' | 'file' | 'image' | 'color' | 'range' | 'hidden' | 'custom';

export type FormLayout = 'vertical' | 'horizontal' | 'inline' | 'grid';

export type FormSize = 'small' | 'medium' | 'large';

export type ValidationTrigger = 'onChange' | 'onBlur' | 'onSubmit' | 'onFocus';

export type FieldStatus = 'valid' | 'invalid' | 'warning' | 'pending';

export interface FormField {
  name: string;
  type: FormFieldType;
  label?: string;
  placeholder?: string;
  description?: string;
  help?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  hidden?: boolean;
  defaultValue?: any;
  value?: any;
  options?: Array<{
    label: string;
    value: any;
    disabled?: boolean;
    group?: string;
    icon?: React.ReactNode;
  }>;
  validation?: ValidationRule[];
  dependencies?: FieldDependency[];
  layout?: {
    span?: number;
    offset?: number;
    xs?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  };
  props?: Record<string, any>;
  render?: (field: FormField, form: FormInstance) => React.ReactNode;
}

export interface ValidationRule {
  type: 'required' | 'email' | 'url' | 'pattern' | 'min' | 'max' | 'minLength' | 'maxLength' | 'enum' | 'custom';
  value?: any;
  message?: string;
  trigger?: ValidationTrigger;
  validator?: (value: any, form: FormInstance) => boolean | Promise<boolean> | string | Promise<string>;
  asyncValidator?: (value: any, form: FormInstance) => Promise<boolean | string>;
  debounce?: number;
}

export interface FieldDependency {
  field: string;
  condition: 'equals' | 'notEquals' | 'contains' | 'notContains' | 'greaterThan' | 'lessThan' | 'exists' | 'notExists' | 'custom';
  value?: any;
  customCondition?: (fieldValue: any, dependencyValue: any, form: FormInstance) => boolean;
  action: 'show' | 'hide' | 'enable' | 'disable' | 'setValue' | 'clearValue' | 'setOptions' | 'validate';
  actionValue?: any;
  debounce?: number;
}

export interface FormSection {
  id: string;
  title?: string;
  description?: string;
  fields: FormField[];
  layout?: FormLayout;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  dependencies?: FieldDependency[];
  visible?: boolean;
}

export interface FormTab {
  id: string;
  title: string;
  icon?: React.ReactNode;
  sections: FormSection[];
  disabled?: boolean;
  visible?: boolean;
}

export interface FormConfig {
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  layout?: FormLayout;
  size?: FormSize;
  tabs?: FormTab[];
  sections?: FormSection[];
  fields?: FormField[];
  submitButton?: {
    text: string;
    icon?: React.ReactNode;
    position?: 'start' | 'center' | 'end';
    fullWidth?: boolean;
    size?: FormSize;
    variant?: string;
  };
  cancelButton?: {
    text: string;
    icon?: React.ReactNode;
    position?: 'start' | 'center' | 'end';
    fullWidth?: boolean;
    size?: FormSize;
    variant?: string;
  };
  resetButton?: {
    text: string;
    icon?: React.ReactNode;
    position?: 'start' | 'center' | 'end';
    fullWidth?: boolean;
    size?: FormSize;
    variant?: string;
  };
  actions?: FormAction[];
  validation?: {
    mode: 'onChange' | 'onBlur' | 'onSubmit';
    showErrors: boolean;
    scrollToError: boolean;
    focusError: boolean;
  };
  submit?: {
    url?: string;
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    headers?: Record<string, string>;
    transformData?: (data: any) => any;
    onSuccess?: (response: any, form: FormInstance) => void;
    onError?: (error: any, form: FormInstance) => void;
    redirect?: string;
  };
  initialValues?: Record<string, any>;
  defaultValues?: Record<string, any>;
}

export interface FormAction {
  id: string;
  type: 'submit' | 'reset' | 'cancel' | 'custom';
  label: string;
  icon?: React.ReactNode;
  variant?: string;
  size?: FormSize;
  position?: 'start' | 'center' | 'end';
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  visible?: boolean;
  onClick?: (form: FormInstance) => void | Promise<void>;
  confirm?: {
    title: string;
    content: string;
    okText?: string;
    cancelText?: string;
  };
}

export interface FormInstance {
  id: string;
  config: FormConfig;
  values: Record<string, any>;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  dirty: boolean;
  valid: boolean;
  submitting: boolean;
  submitted: boolean;
  submitCount: number;

  // Methods
  getValue: (name: string) => any;
  setValue: (name: string, value: any, options?: { validate?: boolean; touch?: boolean }) => void;
  setValues: (values: Record<string, any>, options?: { validate?: boolean; touch?: boolean }) => void;
  reset: (values?: Record<string, any>) => void;
  validate: (fields?: string[]) => Promise<boolean>;
  submit: () => Promise<void>;
  setError: (name: string, error: string) => void;
  clearError: (name: string) => void;
  setTouched: (name: string, touched?: boolean) => void;
  setFieldStatus: (name: string, status: FieldStatus) => void;
  getFieldStatus: (name: string) => FieldStatus;
  isFieldValid: (name: string) => boolean;
  isFieldTouched: (name: string) => boolean;
  isFieldDirty: (name: string) => boolean;
  getFieldError: (name: string) => string;
  watch: (name: string, callback: (value: any) => void) => () => void;
  unwatch: (name: string, callback?: (value: any) => void) => void;
  on: (event: string, callback: (...args: any[]) => void) => () => void;
  off: (event: string, callback?: (...args: any[]) => void) => void;
  emit: (event: string, ...args: any[]) => void;
}

export interface FormFieldProps {
  field: FormField;
  form: FormInstance;
  value: any;
  error?: string;
  status?: FieldStatus;
  onChange: (value: any) => void;
  onBlur: () => void;
  onFocus: () => void;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export interface FormProps {
  config: FormConfig;
  initialValues?: Record<string, any>;
  onSubmit?: (values: Record<string, any>, form: FormInstance) => void | Promise<void>;
  onChange?: (values: Record<string, any>, form: FormInstance) => void;
  onError?: (errors: Record<string, string>, form: FormInstance) => void;
  onReset?: (form: FormInstance) => void;
  validateOnMount?: boolean;
  enableReinitialize?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

export interface FormProviderProps {
  forms: Record<string, FormInstance>;
  children: React.ReactNode;
}

export interface FormContextValue {
  forms: Record<string, FormInstance>;
  registerForm: (id: string, form: FormInstance) => void;
  unregisterForm: (id: string) => void;
  getForm: (id: string) => FormInstance | undefined;
}

export interface FieldArrayProps {
  name: string;
  children: (fields: Array<{
    key: string;
    name: string;
    index: number;
    remove: () => void;
    move: (to: number) => void;
  }>, arrayHelpers: {
    push: (value: any) => void;
    insert: (index: number, value: any) => void;
    remove: (index: number) => void;
    swap: (indexA: number, indexB: number) => void;
    move: (from: number, to: number) => void;
    pop: () => void;
    shift: () => void;
    unshift: (value: any) => void;
    replace: (index: number, value: any) => void;
  }) => React.ReactNode;
}

export interface FormStepProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  completed?: boolean;
  error?: boolean;
  children: React.ReactNode;
}

export interface FormWizardProps {
  steps: FormStepProps[];
  currentStep: number;
  onStepChange?: (step: number) => void;
  showProgress?: boolean;
  showNavigation?: boolean;
  allowSkip?: boolean;
  linear?: boolean;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
  style?: React.CSSProperties;
}

export interface FormValidationSummary {
  valid: boolean;
  errors: Record<string, string>;
  warnings: Record<string, string>;
  fieldCount: number;
  validatedFields: string[];
  invalidFields: string[];
  warningFields: string[];
}

export interface FormSubmissionResult {
  success: boolean;
  data?: any;
  errors?: Record<string, string>;
  message?: string;
  redirect?: string;
  reset?: boolean;
}

export interface FormAutosaveConfig {
  enabled: boolean;
  key?: string;
  debounce?: number;
  maxAge?: number; // milliseconds
  onSave?: (values: Record<string, any>) => void;
  onLoad?: () => Record<string, any> | null;
  onClear?: () => void;
}

export interface FormConditionalLogic {
  conditions: Array<{
    if: {
      field: string;
      operator: 'equals' | 'notEquals' | 'contains' | 'greaterThan' | 'lessThan' | 'isEmpty' | 'isNotEmpty';
      value?: any;
    };
    then: Array<{
      field?: string;
      action: 'show' | 'hide' | 'enable' | 'disable' | 'setValue' | 'clearValue' | 'setRequired' | 'setOptional';
      value?: any;
    }>;
  }>;
}

export interface FormFieldRenderer {
  type: FormFieldType;
  component: React.ComponentType<FormFieldProps>;
  defaultProps?: Partial<FormFieldProps>;
  validationRules?: ValidationRule[];
}

export interface FormTheme {
  layout: {
    spacing: {
      field: string;
      section: string;
      form: string;
    };
    breakpoints: {
      xs: string;
      sm: string;
      md: string;
      lg: string;
      xl: string;
    };
  };
  colors: {
    primary: string;
    secondary: string;
    success: string;
    warning: string;
    error: string;
    info: string;
    text: string;
    textSecondary: string;
    border: string;
    background: string;
    surface: string;
  };
  typography: {
    fontFamily: string;
    fontSize: {
      xs: string;
      sm: string;
      md: string;
      lg: string;
      xl: string;
    };
    fontWeight: {
      light: number;
      normal: number;
      medium: number;
      bold: number;
    };
  };
  components: {
    input: {
      height: string;
      borderRadius: string;
      borderColor: string;
      focusBorderColor: string;
      errorBorderColor: string;
      disabledBackgroundColor: string;
    };
    button: {
      height: string;
      borderRadius: string;
      primaryColor: string;
      secondaryColor: string;
    };
    select: {
      height: string;
      borderRadius: string;
    };
    checkbox: {
      size: string;
    };
    radio: {
      size: string;
    };
  };
}

export interface FormPreset {
  name: string;
  config: FormConfig;
  theme?: Partial<FormTheme>;
  fieldRenderers?: Record<string, FormFieldRenderer>;
}

export interface FormBuilderProps {
  initialConfig?: FormConfig;
  presets?: FormPreset[];
  onConfigChange?: (config: FormConfig) => void;
  onSave?: (config: FormConfig) => void;
  onPreview?: (config: FormConfig) => void;
  previewMode?: boolean;
  theme?: FormTheme;
  className?: string;
  style?: React.CSSProperties;
}

export interface FormFieldEditorProps {
  field: FormField;
  onChange: (field: FormField) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  availableTypes: FormFieldType[];
  className?: string;
  style?: React.CSSProperties;
}

export interface FormLayoutEditorProps {
  config: FormConfig;
  onChange: (config: FormConfig) => void;
  className?: string;
  style?: React.CSSProperties;
}

export interface FormValidator {
  validate: (value: any, rule: ValidationRule, form: FormInstance) => boolean | string | Promise<boolean | string>;
  validateField: (value: any, rules: ValidationRule[], form: FormInstance) => string | null;
  validateForm: (values: Record<string, any>, fields: FormField[], form: FormInstance) => Record<string, string>;
}

export interface FormDataTransformer {
  serialize: (values: Record<string, any>) => any;
  deserialize: (data: any) => Record<string, any>;
  transformForSubmit: (values: Record<string, any>) => any;
  transformFromResponse: (data: any) => Record<string, any>;
}

export interface FormIntegration {
  name: string;
  connect: (config: any) => Promise<void>;
  disconnect: () => Promise<void>;
  submit: (data: any) => Promise<any>;
  validate: (data: any) => Promise<boolean>;
  getOptions?: (field: string) => Promise<Array<{ label: string; value: any }>>;
}

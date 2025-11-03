// UI component type definitions
export type ComponentSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type ComponentVariant = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info' | 'ghost' | 'outline';

export type ThemeMode = 'light' | 'dark' | 'auto';

export type LayoutDirection = 'horizontal' | 'vertical';

export type Alignment = 'start' | 'center' | 'end' | 'stretch';

export type JustifyContent = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';

export type FlexWrap = 'nowrap' | 'wrap' | 'wrap-reverse';

export type Position = 'static' | 'relative' | 'absolute' | 'fixed' | 'sticky';

export type Display = 'block' | 'inline' | 'inline-block' | 'flex' | 'inline-flex' | 'grid' | 'inline-grid' | 'none';

export type TextAlign = 'left' | 'center' | 'right' | 'justify';

export type FontWeight = 'thin' | 'light' | 'normal' | 'medium' | 'semibold' | 'bold' | 'extrabold' | 'black';

export type BorderRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

export type ShadowSize = 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'inner';

export interface Spacing {
  m?: number | string;
  mt?: number | string;
  mr?: number | string;
  mb?: number | string;
  ml?: number | string;
  mx?: number | string;
  my?: number | string;
  p?: number | string;
  pt?: number | string;
  pr?: number | string;
  pb?: number | string;
  pl?: number | string;
  px?: number | string;
  py?: number | string;
}

export interface ColorScheme {
  primary: string;
  secondary: string;
  success: string;
  warning: string;
  error: string;
  info: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  shadow: string;
}

export interface Typography {
  fontFamily: string;
  fontSize: string;
  fontWeight: FontWeight;
  lineHeight: number;
  letterSpacing?: string;
  textTransform?: 'none' | 'capitalize' | 'uppercase' | 'lowercase';
  textDecoration?: 'none' | 'underline' | 'line-through';
}

export interface LayoutProps {
  display?: Display;
  position?: Position;
  top?: number | string;
  right?: number | string;
  bottom?: number | string;
  left?: number | string;
  zIndex?: number;
  width?: number | string;
  height?: number | string;
  minWidth?: number | string;
  minHeight?: number | string;
  maxWidth?: number | string;
  maxHeight?: number | string;
}

export interface FlexProps {
  flexDirection?: LayoutDirection;
  justifyContent?: JustifyContent;
  alignItems?: Alignment;
  alignContent?: Alignment;
  flexWrap?: FlexWrap;
  flexGrow?: number;
  flexShrink?: number;
  flexBasis?: number | string;
  gap?: number | string;
}

export interface GridProps {
  gridTemplateColumns?: string;
  gridTemplateRows?: string;
  gridColumnGap?: number | string;
  gridRowGap?: number | string;
  gridGap?: number | string;
  gridAutoColumns?: string;
  gridAutoRows?: string;
  gridAutoFlow?: 'row' | 'column' | 'dense';
  gridColumnStart?: number | string;
  gridColumnEnd?: number | string;
  gridRowStart?: number | string;
  gridRowEnd?: number | string;
}

export interface BorderProps {
  border?: string;
  borderTop?: string;
  borderRight?: string;
  borderBottom?: string;
  borderLeft?: string;
  borderRadius?: BorderRadius | number | string;
  borderColor?: string;
  borderWidth?: number | string;
}

export interface ShadowProps {
  boxShadow?: ShadowSize | string;
  textShadow?: string;
}

export interface BaseComponentProps {
  id?: string;
  className?: string;
  style?: React.CSSProperties;
  'data-testid'?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  'aria-expanded'?: boolean;
  'aria-haspopup'?: boolean;
  role?: string;
  tabIndex?: number;
}

export interface InteractiveComponentProps extends BaseComponentProps {
  disabled?: boolean;
  loading?: boolean;
  onClick?: (event: React.MouseEvent) => void;
  onFocus?: (event: React.FocusEvent) => void;
  onBlur?: (event: React.FocusEvent) => void;
  onMouseEnter?: (event: React.MouseEvent) => void;
  onMouseLeave?: (event: React.MouseEvent) => void;
}

export interface FormComponentProps extends InteractiveComponentProps {
  name?: string;
  value?: any;
  defaultValue?: any;
  onChange?: (event: React.ChangeEvent) => void;
  onBlur?: (event: React.FocusEvent) => void;
  error?: string;
  required?: boolean;
  readOnly?: boolean;
  placeholder?: string;
}

export interface ContainerProps extends BaseComponentProps, LayoutProps, FlexProps, GridProps {
  as?: React.ElementType;
  size?: ComponentSize;
  fluid?: boolean;
  centered?: boolean;
}

export interface ButtonProps extends InteractiveComponentProps {
  variant?: ComponentVariant;
  size?: ComponentSize;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  children?: React.ReactNode;
  type?: 'button' | 'submit' | 'reset';
  href?: string;
  target?: string;
  rel?: string;
}

export interface InputProps extends FormComponentProps {
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'search';
  size?: ComponentSize;
  variant?: ComponentVariant;
  fullWidth?: boolean;
  startAdornment?: React.ReactNode;
  endAdornment?: React.ReactNode;
  multiline?: boolean;
  rows?: number;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  pattern?: string;
  autoComplete?: string;
  autoFocus?: boolean;
}

export interface SelectProps extends FormComponentProps {
  options: Array<{
    value: any;
    label: string;
    disabled?: boolean;
    group?: string;
  }>;
  multiple?: boolean;
  searchable?: boolean;
  clearable?: boolean;
  size?: ComponentSize;
  variant?: ComponentVariant;
  fullWidth?: boolean;
  placeholder?: string;
  loading?: boolean;
  virtualized?: boolean;
  maxItems?: number;
}

export interface CheckboxProps extends FormComponentProps {
  checked?: boolean;
  defaultChecked?: boolean;
  indeterminate?: boolean;
  label?: string;
  description?: string;
  size?: ComponentSize;
}

export interface RadioProps extends FormComponentProps {
  checked?: boolean;
  defaultChecked?: boolean;
  label?: string;
  description?: string;
  size?: ComponentSize;
  value: any;
}

export interface SwitchProps extends InteractiveComponentProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  size?: ComponentSize;
  disabled?: boolean;
}

export interface ModalProps extends BaseComponentProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
  fullScreen?: boolean;
  closable?: boolean;
  backdrop?: 'static' | 'blur' | 'transparent' | false;
  centered?: boolean;
  scrollable?: boolean;
  persistent?: boolean;
  children: React.ReactNode;
}

export interface DrawerProps extends BaseComponentProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  placement?: 'top' | 'right' | 'bottom' | 'left';
  size?: number | string;
  closable?: boolean;
  mask?: boolean;
  maskClosable?: boolean;
  children: React.ReactNode;
}

export interface TooltipProps extends BaseComponentProps {
  content: React.ReactNode;
  placement?: 'top' | 'right' | 'bottom' | 'left' | 'top-start' | 'top-end' | 'right-start' | 'right-end' | 'bottom-start' | 'bottom-end' | 'left-start' | 'left-end';
  trigger?: 'hover' | 'focus' | 'click' | 'manual';
  delay?: number;
  hideDelay?: number;
  disabled?: boolean;
  children: React.ReactNode;
}

export interface PopoverProps extends BaseComponentProps {
  content: React.ReactNode;
  title?: string;
  placement?: 'top' | 'right' | 'bottom' | 'left' | 'top-start' | 'top-end' | 'right-start' | 'right-end' | 'bottom-start' | 'bottom-end' | 'left-start' | 'left-end';
  trigger?: 'hover' | 'focus' | 'click' | 'manual';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  children: React.ReactNode;
}

export interface TabsProps extends BaseComponentProps {
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (value: string | number) => void;
  orientation?: 'horizontal' | 'vertical';
  size?: ComponentSize;
  variant?: 'line' | 'enclosed' | 'pills' | 'buttons';
  fullWidth?: boolean;
  children: React.ReactNode;
}

export interface TabProps extends InteractiveComponentProps {
  value: string | number;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  children?: React.ReactNode;
}

export interface AccordionProps extends BaseComponentProps {
  multiple?: boolean;
  collapsible?: boolean;
  defaultValue?: string | string[];
  value?: string | string[];
  onChange?: (value: string | string[]) => void;
  size?: ComponentSize;
  variant?: ComponentVariant;
  children: React.ReactNode;
}

export interface AccordionItemProps extends BaseComponentProps {
  value: string;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  children: React.ReactNode;
}

export interface TableProps extends BaseComponentProps {
  data: any[];
  columns: Array<{
    key: string;
    title: string;
    dataIndex?: string;
    render?: (value: any, record: any, index: number) => React.ReactNode;
    sorter?: boolean | ((a: any, b: any) => number);
    filterable?: boolean;
    width?: number | string;
    align?: 'left' | 'center' | 'right';
    ellipsis?: boolean;
    fixed?: 'left' | 'right';
  }>;
  loading?: boolean;
  pagination?: {
    current: number;
    pageSize: number;
    total: number;
    showSizeChanger?: boolean;
    showQuickJumper?: boolean;
    showTotal?: (total: number, range: [number, number]) => string;
    onChange?: (page: number, pageSize: number) => void;
    onShowSizeChange?: (current: number, size: number) => void;
  };
  selectable?: {
    type: 'checkbox' | 'radio';
    onSelect?: (selectedRowKeys: any[], selectedRows: any[]) => void;
    onSelectAll?: (selected: boolean, selectedRows: any[], changeRows: any[]) => void;
    getCheckboxProps?: (record: any) => any;
  };
  expandable?: {
    expandedRowRender: (record: any, index: number, indent: number, expanded: boolean) => React.ReactNode;
    rowExpandable?: (record: any) => boolean;
    onExpand?: (expanded: boolean, record: any) => void;
    defaultExpandedRowKeys?: any[];
    expandedRowKeys?: any[];
    expandIcon?: (props: any) => React.ReactNode;
  };
  sortable?: boolean;
  filterable?: boolean;
  resizable?: boolean;
  striped?: boolean;
  bordered?: boolean;
  size?: ComponentSize;
  scroll?: {
    x?: number | string;
    y?: number | string;
  };
}

export interface CardProps extends BaseComponentProps {
  title?: string;
  subtitle?: string;
  headerExtra?: React.ReactNode;
  cover?: React.ReactNode;
  actions?: React.ReactNode[];
  loading?: boolean;
  hoverable?: boolean;
  bordered?: boolean;
  shadow?: ShadowSize;
  size?: ComponentSize;
  children: React.ReactNode;
}

export interface BadgeProps extends BaseComponentProps {
  count?: number | string;
  showZero?: boolean;
  overflowCount?: number;
  dot?: boolean;
  status?: 'success' | 'error' | 'warning' | 'info' | 'default';
  color?: string;
  text?: string;
  size?: ComponentSize;
  children?: React.ReactNode;
}

export interface AvatarProps extends BaseComponentProps {
  src?: string;
  alt?: string;
  size?: ComponentSize | number;
  shape?: 'circle' | 'square' | 'rounded';
  icon?: React.ReactNode;
  text?: string;
  color?: string;
  backgroundColor?: string;
  border?: boolean;
  borderColor?: string;
  onClick?: () => void;
}

export interface ProgressProps extends BaseComponentProps {
  type?: 'line' | 'circle' | 'dashboard';
  percent: number;
  showInfo?: boolean;
  status?: 'success' | 'error' | 'warning' | 'active';
  strokeWidth?: number;
  strokeColor?: string;
  trailColor?: string;
  width?: number;
  gapDegree?: number;
  gapPosition?: 'top' | 'right' | 'bottom' | 'left';
  format?: (percent: number) => React.ReactNode;
}

export interface SkeletonProps extends BaseComponentProps {
  loading?: boolean;
  avatar?: boolean | { size?: ComponentSize | number; shape?: 'circle' | 'square' };
  title?: boolean | { width?: number | string };
  paragraph?: boolean | { rows?: number; width?: number | string | number[] };
  active?: boolean;
  round?: boolean;
  children?: React.ReactNode;
}

export interface EmptyProps extends BaseComponentProps {
  image?: React.ReactNode;
  description?: string | React.ReactNode;
  children?: React.ReactNode;
}

export interface ResultProps extends BaseComponentProps {
  status?: 'success' | 'error' | 'info' | 'warning' | '404' | '403' | '500';
  title: string | React.ReactNode;
  subTitle?: string | React.ReactNode;
  extra?: React.ReactNode;
  icon?: React.ReactNode;
}

export interface NotificationProps extends BaseComponentProps {
  type: 'success' | 'info' | 'warning' | 'error';
  title?: string;
  message: string | React.ReactNode;
  description?: string | React.ReactNode;
  duration?: number;
  closable?: boolean;
  onClose?: () => void;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export interface MessageProps extends BaseComponentProps {
  type: 'success' | 'info' | 'warning' | 'error' | 'loading';
  content: string | React.ReactNode;
  duration?: number;
  closable?: boolean;
  onClose?: () => void;
}

export interface AlertProps extends BaseComponentProps {
  type: 'success' | 'info' | 'warning' | 'error';
  message: string | React.ReactNode;
  description?: string | React.ReactNode;
  closable?: boolean;
  onClose?: () => void;
  action?: React.ReactNode;
  showIcon?: boolean;
  banner?: boolean;
}

export interface SpinProps extends BaseComponentProps {
  spinning?: boolean;
  size?: ComponentSize;
  tip?: string;
  delay?: number;
  wrapperClassName?: string;
  children?: React.ReactNode;
}

export interface DividerProps extends BaseComponentProps {
  orientation?: 'left' | 'right' | 'center';
  orientationMargin?: number | string;
  type?: 'horizontal' | 'vertical';
  dashed?: boolean;
  plain?: boolean;
  children?: React.ReactNode;
}

export interface BreadcrumbProps extends BaseComponentProps {
  separator?: string | React.ReactNode;
  maxCount?: number;
  items: Array<{
    title: string | React.ReactNode;
    href?: string;
    onClick?: () => void;
    icon?: React.ReactNode;
  }>;
}

export interface PaginationProps extends BaseComponentProps {
  current: number;
  total: number;
  pageSize?: number;
  defaultPageSize?: number;
  pageSizeOptions?: string[];
  showSizeChanger?: boolean;
  showQuickJumper?: boolean;
  showTotal?: (total: number, range: [number, number]) => string;
  size?: ComponentSize;
  simple?: boolean;
  disabled?: boolean;
  hideOnSinglePage?: boolean;
  onChange?: (page: number, pageSize: number) => void;
  onShowSizeChange?: (current: number, size: number) => void;
}

export interface DropdownProps extends BaseComponentProps {
  overlay: React.ReactNode;
  trigger?: ('click' | 'hover' | 'contextMenu')[];
  placement?: 'topLeft' | 'topCenter' | 'topRight' | 'bottomLeft' | 'bottomCenter' | 'bottomRight' | 'top' | 'bottom';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  destroyPopupOnHide?: boolean;
  children: React.ReactNode;
}

export interface MenuProps extends BaseComponentProps {
  mode?: 'vertical' | 'horizontal' | 'inline';
  theme?: 'light' | 'dark';
  selectable?: boolean;
  multiple?: boolean;
  defaultSelectedKeys?: string[];
  selectedKeys?: string[];
  defaultOpenKeys?: string[];
  openKeys?: string[];
  onSelect?: (param: { item: any; key: string; selectedKeys: string[] }) => void;
  onDeselect?: (param: { item: any; key: string; selectedKeys: string[] }) => void;
  onOpenChange?: (openKeys: string[]) => void;
  onClick?: (param: { item: any; key: string; keyPath: string[] }) => void;
  style?: React.CSSProperties;
  className?: string;
  children?: React.ReactNode;
}

export interface StepsProps extends BaseComponentProps {
  type?: 'default' | 'navigation' | 'inline';
  current?: number;
  direction?: 'horizontal' | 'vertical';
  labelPlacement?: 'horizontal' | 'vertical';
  progressDot?: boolean | ((iconDot: any, { index, status, title, description }: any) => React.ReactNode);
  size?: ComponentSize;
  status?: 'wait' | 'process' | 'finish' | 'error';
  initial?: number;
  onChange?: (current: number) => void;
  children: React.ReactNode;
}

export interface StepProps extends BaseComponentProps {
  title: string | React.ReactNode;
  subTitle?: string | React.ReactNode;
  description?: string | React.ReactNode;
  icon?: React.ReactNode;
  status?: 'wait' | 'process' | 'finish' | 'error';
  disabled?: boolean;
}

export interface TimelineProps extends BaseComponentProps {
  mode?: 'left' | 'alternate' | 'right';
  pending?: boolean | React.ReactNode;
  pendingDot?: React.ReactNode;
  reverse?: boolean;
  children: React.ReactNode;
}

export interface TimelineItemProps extends BaseComponentProps {
  color?: string;
  dot?: React.ReactNode;
  position?: string;
  label?: string | React.ReactNode;
  children?: React.ReactNode;
}

export interface UploadProps extends BaseComponentProps {
  accept?: string;
  action?: string;
  beforeUpload?: (file: File, fileList: File[]) => boolean | Promise<any>;
  customRequest?: (options: any) => void;
  data?: Record<string, any> | ((file: File) => Record<string, any>);
  defaultFileList?: Array<{
    uid: string;
    name: string;
    status: 'uploading' | 'done' | 'error' | 'removed';
    response?: any;
    linkProps?: any;
    xhr?: any;
    url?: string;
    type?: string;
    size?: number;
    originFileObj?: File;
  }>;
  disabled?: boolean;
  fileList?: Array<any>;
  headers?: Record<string, string>;
  listType?: 'text' | 'picture' | 'picture-card';
  method?: 'POST' | 'PUT' | 'PATCH';
  multiple?: boolean;
  name?: 'file';
  previewFile?: (file: File) => Promise<string>;
  showUploadList?: boolean | { showPreviewIcon?: boolean; showDownloadIcon?: boolean; showRemoveIcon?: boolean };
  supportServerRender?: boolean;
  withCredentials?: boolean;
  openFileDialogOnClick?: boolean;
  onChange?: (info: any) => void;
  onPreview?: (file: any) => void;
  onDownload?: (file: any) => void;
  onRemove?: (file: any) => void;
  transformFile?: (file: File) => string | Blob | File | Promise<string | Blob | File>;
}

export interface DatePickerProps extends FormComponentProps {
  value?: Date;
  defaultValue?: Date;
  format?: string;
  showTime?: boolean | object;
  disabledDate?: (current: Date) => boolean;
  disabledTime?: (current: Date) => any;
  showToday?: boolean;
  showNow?: boolean;
  size?: ComponentSize;
  variant?: ComponentVariant;
  fullWidth?: boolean;
  placeholder?: string;
  allowClear?: boolean;
  autoFocus?: boolean;
  inputReadOnly?: boolean;
  mode?: 'date' | 'month' | 'year' | 'time' | 'datetime';
  picker?: 'date' | 'month' | 'year' | 'time' | 'datetime';
  popupStyle?: React.CSSProperties;
  dropdownClassName?: string;
  locale?: any;
}

export interface TimePickerProps extends FormComponentProps {
  value?: Date;
  defaultValue?: Date;
  format?: string;
  size?: ComponentSize;
  variant?: ComponentVariant;
  fullWidth?: boolean;
  placeholder?: string;
  allowClear?: boolean;
  autoFocus?: boolean;
  inputReadOnly?: boolean;
  clearText?: string;
  disabledHours?: () => number[];
  disabledMinutes?: (selectedHour: number) => number[];
  disabledSeconds?: (selectedHour: number, selectedMinute: number) => number[];
  hideDisabledOptions?: boolean;
  use12Hours?: boolean;
  hourStep?: number;
  minuteStep?: number;
  secondStep?: number;
  popupStyle?: React.CSSProperties;
  dropdownClassName?: string;
  locale?: any;
}

export interface RangePickerProps extends FormComponentProps {
  value?: [Date, Date];
  defaultValue?: [Date, Date];
  format?: string;
  showTime?: boolean | object;
  disabledDate?: (current: Date) => boolean;
  disabledTime?: (current: Date, type: 'start' | 'end') => any;
  size?: ComponentSize;
  variant?: ComponentVariant;
  fullWidth?: boolean;
  placeholder?: [string, string];
  allowClear?: boolean;
  autoFocus?: boolean;
  inputReadOnly?: boolean;
  mode?: ['date', 'date'] | ['month', 'month'] | ['year', 'year'] | ['time', 'time'] | ['datetime', 'datetime'];
  separator?: string;
  popupStyle?: React.CSSProperties;
  dropdownClassName?: string;
  locale?: any;
}

import React from 'react';
import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
// One import per icon, so the rest of the set stays out of the app.
import ActivityIcon from 'lucide-react-native/icons/activity';
import ArrowRightIcon from 'lucide-react-native/icons/arrow-right';
import AtSignIcon from 'lucide-react-native/icons/at-sign';
import AwardIcon from 'lucide-react-native/icons/award';
import BanknoteIcon from 'lucide-react-native/icons/banknote';
import BellIcon from 'lucide-react-native/icons/bell';
import BellOffIcon from 'lucide-react-native/icons/bell-off';
import BriefcaseIcon from 'lucide-react-native/icons/briefcase';
import Building2Icon from 'lucide-react-native/icons/building-2';
import CalendarDaysIcon from 'lucide-react-native/icons/calendar-days';
import CameraIcon from 'lucide-react-native/icons/camera';
import ChartColumnIcon from 'lucide-react-native/icons/chart-column';
import CheckIcon from 'lucide-react-native/icons/check';
import CheckCheckIcon from 'lucide-react-native/icons/check-check';
import ChevronDownIcon from 'lucide-react-native/icons/chevron-down';
import ChevronLeftIcon from 'lucide-react-native/icons/chevron-left';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import CircleIcon from 'lucide-react-native/icons/circle';
import CircleAlertIcon from 'lucide-react-native/icons/circle-alert';
import CircleCheckIcon from 'lucide-react-native/icons/circle-check';
import CirclePlayIcon from 'lucide-react-native/icons/circle-play';
import CirclePlusIcon from 'lucide-react-native/icons/circle-plus';
import CircleXIcon from 'lucide-react-native/icons/circle-x';
import ClockIcon from 'lucide-react-native/icons/clock';
import CloudUploadIcon from 'lucide-react-native/icons/cloud-upload';
import CodeIcon from 'lucide-react-native/icons/code';
import CompassIcon from 'lucide-react-native/icons/compass';
import CreditCardIcon from 'lucide-react-native/icons/credit-card';
import EyeIcon from 'lucide-react-native/icons/eye';
import EyeOffIcon from 'lucide-react-native/icons/eye-off';
import FileInputIcon from 'lucide-react-native/icons/file-input';
import FileTextIcon from 'lucide-react-native/icons/file-text';
import FlagIcon from 'lucide-react-native/icons/flag';
import FlameIcon from 'lucide-react-native/icons/flame';
import FolderOpenIcon from 'lucide-react-native/icons/folder-open';
import FunnelIcon from 'lucide-react-native/icons/funnel';
import BanIcon from 'lucide-react-native/icons/ban';
import GraduationCapIcon from 'lucide-react-native/icons/graduation-cap';
import HourglassIcon from 'lucide-react-native/icons/hourglass';
import HouseIcon from 'lucide-react-native/icons/house';
import IdCardIcon from 'lucide-react-native/icons/id-card';
import ImageIcon from 'lucide-react-native/icons/image';
import ImagesIcon from 'lucide-react-native/icons/images';
import InboxIcon from 'lucide-react-native/icons/inbox';
import LayersIcon from 'lucide-react-native/icons/layers';
import Layers2Icon from 'lucide-react-native/icons/layers-2';
import LayoutGridIcon from 'lucide-react-native/icons/layout-grid';
import LibraryIcon from 'lucide-react-native/icons/library';
import LinkIcon from 'lucide-react-native/icons/link';
import ListIcon from 'lucide-react-native/icons/list';
import LogOutIcon from 'lucide-react-native/icons/log-out';
import MailIcon from 'lucide-react-native/icons/mail';
import MapPinIcon from 'lucide-react-native/icons/map-pin';
import MegaphoneIcon from 'lucide-react-native/icons/megaphone';
import MessageCircleIcon from 'lucide-react-native/icons/message-circle';
import MessageCircleMoreIcon from 'lucide-react-native/icons/message-circle-more';
import MessagesSquareIcon from 'lucide-react-native/icons/messages-square';
import PaperclipIcon from 'lucide-react-native/icons/paperclip';
import PhoneIcon from 'lucide-react-native/icons/phone';
import PlayIcon from 'lucide-react-native/icons/play';
import PlusIcon from 'lucide-react-native/icons/plus';
import PrinterIcon from 'lucide-react-native/icons/printer';
import RefreshCwIcon from 'lucide-react-native/icons/refresh-cw';
import SearchIcon from 'lucide-react-native/icons/search';
import SendIcon from 'lucide-react-native/icons/send';
import Share2Icon from 'lucide-react-native/icons/share-2';
import ShieldCheckIcon from 'lucide-react-native/icons/shield-check';
import SparklesIcon from 'lucide-react-native/icons/sparkles';
import SquareCheckIcon from 'lucide-react-native/icons/square-check';
import SquarePenIcon from 'lucide-react-native/icons/square-pen';
import StoreIcon from 'lucide-react-native/icons/store';
import Trash2Icon from 'lucide-react-native/icons/trash-2';
import TrendingUpIcon from 'lucide-react-native/icons/trending-up';
import TriangleAlertIcon from 'lucide-react-native/icons/triangle-alert';
import TrophyIcon from 'lucide-react-native/icons/trophy';
import UserIcon from 'lucide-react-native/icons/user';
import UsersIcon from 'lucide-react-native/icons/users';
import VideoIcon from 'lucide-react-native/icons/video';
import WalletIcon from 'lucide-react-native/icons/wallet';
import XIcon from 'lucide-react-native/icons/x';

const ICONS = {
  'add': PlusIcon,
  'add-circle-outline': CirclePlusIcon,
  'albums-outline': Layers2Icon,
  'alert-circle': CircleAlertIcon,
  'arrow-forward': ArrowRightIcon,
  'at': AtSignIcon,
  'attach': PaperclipIcon,
  'bar-chart': ChartColumnIcon,
  'briefcase': BriefcaseIcon,
  'briefcase-outline': BriefcaseIcon,
  'business': Building2Icon,
  'calendar': CalendarDaysIcon,
  'calendar-outline': CalendarDaysIcon,
  'call-outline': PhoneIcon,
  'camera-outline': CameraIcon,
  'card': CreditCardIcon,
  'cash': BanknoteIcon,
  'chatbubble': MessageCircleIcon,
  'chatbubble-outline': MessageCircleIcon,
  'chatbubble-ellipses-outline': MessageCircleMoreIcon,
  'chatbubbles': MessagesSquareIcon,
  'chatbubbles-outline': MessagesSquareIcon,
  'checkbox': SquareCheckIcon,
  'checkbox-outline': SquareCheckIcon,
  'checkmark': CheckIcon,
  'checkmark-circle': CircleCheckIcon,
  'checkmark-done': CheckCheckIcon,
  'chevron-back': ChevronLeftIcon,
  'chevron-down': ChevronDownIcon,
  'chevron-forward': ChevronRightIcon,
  'close': XIcon,
  'close-circle': CircleXIcon,
  'cloud-upload-outline': CloudUploadIcon,
  'code': CodeIcon,
  'compass': CompassIcon,
  'create': SquarePenIcon,
  'create-outline': SquarePenIcon,
  'document-attach': FileInputIcon,
  'document-text': FileTextIcon,
  'document-text-outline': FileTextIcon,
  'ellipse-outline': CircleIcon,
  'exit': LogOutIcon,
  'eye': EyeIcon,
  'eye-outline': EyeIcon,
  'eye-off-outline': EyeOffIcon,
  'file-tray-outline': InboxIcon,
  'flag': FlagIcon,
  'flag-outline': FlagIcon,
  'flame': FlameIcon,
  'folder-open-outline': FolderOpenIcon,
  'funnel': FunnelIcon,
  'funnel-outline': FunnelIcon,
  'grid': LayoutGridIcon,
  'grid-outline': LayoutGridIcon,
  'home': HouseIcon,
  'home-outline': HouseIcon,
  'hourglass': HourglassIcon,
  'id-card': IdCardIcon,
  'id-card-outline': IdCardIcon,
  'image': ImageIcon,
  'image-outline': ImageIcon,
  'images': ImagesIcon,
  'layers': LayersIcon,
  'library': LibraryIcon,
  'link': LinkIcon,
  'list': ListIcon,
  'location': MapPinIcon,
  'mail-outline': MailIcon,
  'megaphone': MegaphoneIcon,
  'notifications': BellIcon,
  'notifications-outline': BellIcon,
  'notifications-off-outline': BellOffIcon,
  'people': UsersIcon,
  'people-outline': UsersIcon,
  'person': UserIcon,
  'play': PlayIcon,
  'play-circle': CirclePlayIcon,
  'print': PrinterIcon,
  'pulse': ActivityIcon,
  'refresh': RefreshCwIcon,
  'ribbon-outline': AwardIcon,
  'school': GraduationCapIcon,
  'search': SearchIcon,
  'send': SendIcon,
  'share-outline': Share2Icon,
  'shield-checkmark': ShieldCheckIcon,
  'shield-checkmark-outline': ShieldCheckIcon,
  'sparkles': SparklesIcon,
  'storefront': StoreIcon,
  'time': ClockIcon,
  'trash-outline': Trash2Icon,
  'trending-up': TrendingUpIcon,
  'trophy': TrophyIcon,
  'videocam': VideoIcon,
  'videocam-outline': VideoIcon,
  'ban': BanIcon,
  'wallet': WalletIcon,
  'wallet-outline': WalletIcon,
  'warning': TriangleAlertIcon,
} satisfies Record<string, LucideIcon>;
export type IconName = keyof typeof ICONS;

/** Every icon in the app: SVG line icons from one set (Lucide), with the same stroke at any size. */
export function Icon({ name, size = 20, color = '#fff', weight = 2, fill = 'none', accessibilityLabel }: { name: IconName; size?: number; color?: string; weight?: number; fill?: string; accessibilityLabel?: string }) {
  const Svg = ICONS[name];
  const icon = <Svg size={size} color={color} fill={fill} strokeWidth={weight} absoluteStrokeWidth={size > 30} />;
  return accessibilityLabel ? <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>{icon}</View> : icon;
}

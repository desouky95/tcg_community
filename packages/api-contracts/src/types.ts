export type Id = string | number;

export type FilterItem = {
  name: string;
  display: string;
  options: FilterOption[];
};
export type FilterOption = {
  value: number | string;
  display: string;
};
export type APIResponseMeta = {
  version?: number;
  serverTimestamp?: string;
  nextCursor?: string | null;
  total?: number;
  currentPage?: number;
  lastPage?: number;
  filters?: Array<FilterItem>;
};

export type APIResponse<T, M extends object = APIResponseMeta> = {
  data: T;
  meta?: M;
  requestId?: string;
};
export type Category = {
  id: string;
  name: string;
  slug: string;
  parentId: number;
  children: Category[];
  parent?: Category;
  checklists?: Checklist[];
};

export type CategoryCreatePayload = {
  name: string;
  parentId?: string;
  subcategories?: string[];
};

export type CategoryUpdatePayload = {
  name: string;
  parentId?: string;
};

export type ExtendedCategory = Omit<Category, "children"> & {
  userChecklists: UserChecklist[];
  children: ExtendedCategory[];
  slug?: string;
  parent?: Category;
  checklists?: Checklist[];
};

export type User = {
  id: Id;
  fullName: string;
  username: string;
  email: string | null;
  emailVerified?: boolean;
  mobile: string | null;
  role: "admin" | "user" | "super_admin";
  blocked: boolean;
  points: number;
  positiveReviewsCount: number;
  negativeReviewsCount: number;
  lastLoginAt: string | null;
  governorate: string | null;
  notReadyForSwap: boolean;
  isVerified: boolean;
  checklists?: UserChecklist[];
};

export type ExtendedUser = User & { categories: ExtendedCategory[] };

export type UserChecklist = {
  id: string;
  version?: number;
  checklistId: string;
  name: string;
  missingList: string | null;
  duplicatesList: string | null;
  collectedList: string | null;
  missingListArray?: string[];
  duplicatesListArray?: string[];
  collectedListArray?: string[];
  updatedAt: string;
  subCategory?: Category[];
  checklist?: Checklist;
};

export type Review = {
  id: string;
  reviewerId: string;
  targetUserId: string;
  type: "positive" | "negative";
  comment: string;
};

export type ReviewMutationResponse = { review: Review; newPoints: number };

export type Card = {
  id: number;
  checklistId: number | null;
  number: string;
  name: string;
  type: string | null;
  section: string | null;
  variant: string | null;
  baseCardId: number | null;
  status?: 'draft' | 'published' | 'archived';
  needCount?: number;
  holdCount?: number;
  offerCount?: number;
  ratio?: string;
  order: number;
  /** Collector Disk card art, or null when none was uploaded. */
  imageUrl?: string | null;
  /** 320px WebP of the same art, for tiles. */
  thumbnailUrl?: string | null;
  userCard?: { quantity: number; wantedQuantity: number; duplicates: number } | null;
};

export type CardImage = {
  id: number;
  number: string;
  name: string;
  section: string | null;
  variant: string | null;
  imageUrl: string | null;
};

export type CardDetail = {
  card: Card;
  baseCard: Card;
  variants: Card[];
};

export type Checklist = {
  id: string;
  version?: number;
  status?: 'draft' | 'published' | 'archived';
  type: "card" | "sticker";
  name: string;
  year: number;
  totalCards: number;
  categoryId: number;
  subcategoryId: number | null;
  category?: Category;
  subcategory?: Category;
  cards?: Card[];
  userChecklist?: UserChecklist;
  coverImageUrl?: string | null;
  slug: string;
  needs: number;
  holds: number;
  offers: number;
};

export type UserSnippet = { id: number; username: string; fullName: string };

export type ConversationListDto = {
  id: number;
  otherUser: UserSnippet;
  lastMessage: {
    content: string;
    createdAt: string;
    senderId: number;
    isRead: boolean;
  } | null;
  unreadCount: number;
  updatedAt: string;
};

export type SwapDealStatus =
  | "pending"
  | "accepted"
  | "in_progress"
  | "shipping"
  | "completed"
  | "cancelled";
export type SwapType = "in_person" | "postal";

export type SwapDealDto = {
  id: number;
  conversationId: number;
  createdByUserId: number;
  status: SwapDealStatus;
  swapType: SwapType;
  offeredCards: string;
  requestedCards: string;
  user1QrScanned: boolean;
  user2QrScanned: boolean;
  user1PhotoUrl: string | null;
  user2PhotoUrl: string | null;
  user1Tracking: string | null;
  user2Tracking: string | null;
  user1Received: boolean;
  user2Received: boolean;
  createdAt: string;
  updatedAt: string;
};

export type MessageDto = {
  id: number;
  conversationId: number;
  senderId: number;
  content: string;
  isRead: boolean;
  type: "text" | "deal";
  dealId: number | null;
  deal?: SwapDealDto;
  createdAt: string;
  sender: UserSnippet;
};

export type ConversationMeta = {
  conversationId: number;
  otherUser: UserSnippet & { lastLoginAt: string | null };
  activeDeal: SwapDealDto | null;
  pagination: {
    total: number;
    perPage: number;
    currentPage: number;
    lastPage: number;
  };
};

export type ConversationMessagesResponse = {
  meta: ConversationMeta;
  data: MessageDto[];
};

export type ConversationMessagesApiResponse = APIResponse<
  MessageDto[],
  ConversationMeta
> & {
  meta: ConversationMeta;
};

export type LastLogin =
  | "online"
  | "today"
  | "week"
  | "month"
  | "6months"
  | "all";
export type SearchFilters = {
  checklists?: number[];
  regions: string;
  lastLogin: LastLogin;
};
export type SwapResultMatch = {
  checklistId: number;
  checklist: Checklist;
  theyOffer: string[];
  theyNeed: string[];
};
export type SwapResult = {
  user: {
    id: number;
    fullName: string;
    username: string;
    governorate: string | null;
    lastLoginAt: string;
  };
  totalMutalTrades: number;
  matches: SwapResultMatch[];
};

export type SignupInput = {
  mobile: string;
  fullName: string;
  username: string;
  email: string;
  password: string;
  passwordConfirmation: string;
  governorate: string;
  locale?: "en" | "ar";
};
export type FacebookPendingResponse = {
  destination: "public" | "collector";
  email: string | null;
  returnTo: string;
  signupStarted: boolean;
  mobile: string | null;
};
export type FacebookVerifyInput = { mobile: string; otp: string };
export type FacebookLinkResponse = { returnTo: string };
export type LoginInput = { uid: string; password: string };
/** Browser authentication is established by the HttpOnly session cookie. */
export type AuthSession = { user: ExtendedUser | User; token?: string };
export type AuthResponse = APIResponse<AuthSession>;
export type SignupResponse = APIResponse<{
  user: Pick<User, "id" | "fullName" | "username" | "email" | "mobile" | "role" | "blocked" | "governorate" | "lastLoginAt">;
  emailVerification?: "sent" | "unavailable";
  requestId: string;
  serverTimestamp: string;
}>;
export type ProfileUpdateResponse = APIResponse<{
  message: string;
  user: User;
}>;
export type SwapSearchInput = {
  checklists?: number[];
  regions?: string;
  lastLogin?: LastLogin;
};
export type ProposeSwapDealInput = {
  conversation_id: number;
  swap_type: SwapType;
  offered_cards: string;
  requested_cards: string;
};

export type ChecklistWriteFields = {
  totalCards?: number | string;
  type: "sticker" | "card";
  name: string;
  year: string;
  categoryId: string;
};

export type ChecklistWritePayload = ChecklistWriteFields | FormData;

export { AxiosError } from "axios";

export type ScrapperCollection = {
  job: {
    name: string;
    parentPath: string;
    createdAt: string | null;
    status: "queued" | "running" | "completed" | "failed";
  };
  collections: {
    name: string;
    content: {
      source: string;
      key: string;
      sourceUrl?: string;
      requestedUrl?: string;
      outcome?: "updated" | "partial" | "review" | "relink" | "rejected" | "scraped";
      reason?: string;
      checklistId?: number;
      scrapedAt: Date;
      title: string;
      year: number;
      advertisedCardCount: number | null;
      checklistCardCount: number;
      skippedRows?: number;
      imageUrl: string;
    };
  }[];
};

export type ImportChecklistPayload = {
  file: File;
  treatEmptyAsMissing: boolean;
};

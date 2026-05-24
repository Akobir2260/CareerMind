export type Role = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';
export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type Level = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type LessonType = 'VIDEO' | 'PDF' | 'TEXT' | 'QUIZ';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'REFUNDED';
export type BadgeType =
  | 'FIRST_LESSON'
  | 'STREAK_7'
  | 'STREAK_30'
  | 'COURSE_COMPLETE'
  | 'FAST_LEARNER'
  | 'NIGHT_OWL';

export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  role: Role;
  isEmailVerified: boolean;
  streakDays: number;
  totalXp: number;
  dailyGoalMin?: number;
  learningGoal?: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  parentId?: string;
}

export interface Course {
  id: string;
  instructorId: string;
  instructor: Pick<User, 'id' | 'fullName' | 'avatarUrl'>;
  category: Category;
  title: string;
  description: string;
  shortDescription: string;
  thumbnailUrl?: string;
  price: number;
  discountPrice?: number;
  level: Level;
  language: string;
  status: CourseStatus;
  durationMinutes: number;
  lessonsCount: number;
  studentsCount: number;
  ratingAvg: number;
  aiEnabled: boolean;
  createdAt: string;
}

export interface Module {
  id: string;
  courseId: string;
  title: string;
  orderIndex: number;
  lessons: Lesson[];
}

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  type: LessonType;
  youtubeVideoId?: string;
  videoDurationSec?: number;
  content?: string;
  resources?: { name: string; url: string; type: string }[];
  orderIndex: number;
  isFreePreview: boolean;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  enrolledAt: string;
  progressPercent: number;
  completedAt?: string;
  course: Course;
}

export interface LessonProgress {
  lessonId: string;
  watchedPercent: number;
  isCompleted: boolean;
}

export interface Certificate {
  id: string;
  courseId: string;
  pdfUrl: string;
  shareToken: string;
  issuedAt: string;
  course: Pick<Course, 'id' | 'title' | 'thumbnailUrl'>;
}

export interface AiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CourseFilters {
  categoryId?: string;
  level?: Level;
  language?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sort?: 'popular' | 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  limit?: number;
}

import { redirect } from 'next/navigation';

export default function Home() {
  // Always land on login; authenticated users are bounced to /dashboard by the login page.
  redirect('/login');
}

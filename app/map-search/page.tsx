import { redirect } from 'next/navigation';

export default function MapSearchPage() {
  redirect('/listings/?view=map');
}

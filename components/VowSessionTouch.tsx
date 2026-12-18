'use client';

import { useEffect } from 'react';
import { touchVowSession } from '../app/sold/activity';

export function VowSessionTouch() {
  useEffect(() => { touchVowSession(); }, []);
  return null;
}

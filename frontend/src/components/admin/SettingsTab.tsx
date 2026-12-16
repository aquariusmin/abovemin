"use client";

import { useEffect, useState } from 'react';
import { cloudinary } from '@/lib/cloudinary';
import { adminFetch, errorMessage } from '@/lib/admin/client';
import { SectionHeader, StatusLine, type Message } from './AdminUi';
import PhotoPicker from './PhotoPicker';
import OrphanScan from './OrphanScan';
import MetadataFill from './MetadataFill';
import PlacesEditor from './PlacesEditor';
import { BTN_SM, INPUT_CLASS, LABEL_CLASS, PANEL_CLASS } from './adminStyles';
import { useRetryAfterRelogin } from './SessionRetry';

export default function SettingsTab() {
  const [placesKey, setPlacesKey] = useState(0);
  return (
    <div className="space-y-10">
      <HeroSettings />
      <MetadataFill onPlacesAdded={() => setPlacesKey(k => k + 1)} />
      <PlacesEditor reloadKey={placesKey} />
      <OrphanScan />
    </div>
  );
}

function HeroSettings() {
  const [loaded, setLoaded] = useState(false);
  const [heroImage, setHeroImage] = useState('');
  const [heroTitle, setHeroTitle] = useState('');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [heroMode, setHeroMode] = useState<'fixed' | 'hour'>('fixed');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [picking, setPicking] = useState(false);
  const [albums, setAlbums] = useState<Array<{ slug: string; title: string }>>([]);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await adminFetch<Record<string, string>>('/api/admin/settings');
        if (cancelled) return;
        setHeroImage(data.hero_image || '');
        setHeroTitle(data.hero_title || '');
        setHeroSubtitle(data.hero_subtitle || '');
        setHeroMode(data.hero_mode === 'hour' ? 'hour' : 'fixed');
        setLoaded(true);
        setMessage(null);
      } catch (e) {
        if (!cancelled) setMessage({ tone: 'error', text: errorMessage(e, '설정을 불러오지 못했습니다.') });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useRetryAfterRelogin(!loaded && message?.tone === 'error', () => setReloadKey(k => k + 1));

  async function openPicker() {
    setPicking(v => !v);
    if (albums.length > 0) return;
    try {
      const data = await adminFetch<{ albums: Array<{ slug: string; title: string }> }>('/api/admin/albums');
      setAlbums(data.albums);
    } catch {
      // 앨범 필터 없이도 검색으로 고를 수 있다.
    }
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      await adminFetch('/api/admin/settings', 'PATCH', {
        hero_image: heroImage,
        hero_title: heroTitle,
        hero_subtitle: heroSubtitle,
        hero_mode: heroMode,
      });
      setMessage({ tone: 'ok', text: '저장했습니다. 홈에 바로 반영됩니다.' });
    } catch (e) {
      // 서버가 준 이유를 그대로 보여준다 — "저장 실패"만으로는 무엇이 틀렸는지 모른다.
      setMessage({ tone: 'error', text: errorMessage(e, '저장에 실패했습니다.') });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={`${PANEL_CLASS} space-y-5 p-5 md:p-6`}>
      <SectionHeader
        eyebrow="홈 히어로"
        title="히어로 이미지 & 문구"
        actions={
          <button type="button" onClick={save} disabled={saving || !loaded} className={`btn-primary ${BTN_SM}`}>
            {saving ? '저장 중…' : '저장'}
          </button>
        }
      />
      <StatusLine message={message} />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label htmlFor="hero-title" className={LABEL_CLASS}>타이틀</label>
          <input id="hero-title" className={INPUT_CLASS} value={heroTitle} onChange={e => setHeroTitle(e.target.value)} placeholder="Collecting the Winter Light" />
        </div>
        <div>
          <label htmlFor="hero-subtitle" className={LABEL_CLASS}>서브타이틀 <span className="font-normal text-muted-foreground">(지금 홈에는 나오지 않습니다)</span></label>
          <input id="hero-subtitle" className={INPUT_CLASS} value={heroSubtitle} onChange={e => setHeroSubtitle(e.target.value)} placeholder="무심코 지나친 숲의 색깔…" />
        </div>
      </div>

      <fieldset>
        <legend className={LABEL_CLASS}>첫 사진</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-body">
          <label className="inline-flex items-center gap-2">
            <input type="radio" name="hero-mode" checked={heroMode === 'fixed'} onChange={() => setHeroMode('fixed')} />
            아래에서 고른 사진
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="radio" name="hero-mode" checked={heroMode === 'hour'} onChange={() => setHeroMode('hour')} />
            지금 시각에 찍은 사진
          </label>
        </div>
        {heroMode === 'hour' && (
          <p className="mt-2 text-[13px] text-muted-foreground">
            서울 시각과 같은 시(없으면 앞뒤 세 시간 안)에 찍은, 긴 변 1200px 이상인 사진을 한 시간마다 바꿔 겁니다. 맞는 사진이 없으면 아래 사진을 씁니다.
          </p>
        )}
      </fieldset>

      <div>
        <label htmlFor="hero-image" className={LABEL_CLASS}>이미지 URL (Cloudinary 또는 Unsplash)</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="hero-image"
            className={`${INPUT_CLASS} font-mono text-[13px]`}
            value={heroImage}
            onChange={e => setHeroImage(e.target.value)}
            placeholder="https://res.cloudinary.com/..."
          />
          <button type="button" onClick={() => void openPicker()} aria-expanded={picking} className={`btn-outline ${BTN_SM} shrink-0`}>
            {picking ? '닫기' : '아카이브에서 고르기'}
          </button>
        </div>
      </div>

      {picking && (
        <div className="rounded-lg border border-border bg-canvas p-3 md:p-4">
          <PhotoPicker
            albums={albums}
            selectedSrc={heroImage}
            onPick={photo => {
              setHeroImage(photo.src);
              setPicking(false);
              setMessage({ tone: 'ok', text: '이미지를 골랐습니다. 저장을 눌러야 홈에 반영됩니다.' });
            }}
          />
        </div>
      )}

      {heroImage && /^https:\/\/.+/.test(heroImage) && (
        <div>
          <p className="label-ko mb-2 text-muted-foreground">
            미리보기 <span className="text-[12px]">— 홈에서도 이 비율 그대로 실립니다</span>
          </p>
          {/* 고정 비율·object-cover 없음 — 홈 히어로는 사진 비율 그대로라 크롭을 보여 주면 안 된다. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cloudinary(heroImage, { width: 800 })} alt="히어로 미리보기" className="block h-auto w-full max-w-md rounded-lg bg-surface" />
        </div>
      )}
    </section>
  );
}

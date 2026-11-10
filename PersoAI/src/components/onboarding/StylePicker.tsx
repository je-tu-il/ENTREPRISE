'use client';

import { useState } from 'react';
import { VisualStyle } from '@/lib/types';

interface Props {
    selected: VisualStyle | null;
    onSelect: (style: VisualStyle) => void;
}

const STYLES: { id: VisualStyle; icon: string; title: string; desc: string }[] = [
    {
        id: 'realistic',
        icon: '🎭',
        title: 'Réaliste',
        desc: 'Photo-réaliste, détaillé et naturel',
    },
    {
        id: 'manga',
        icon: '⛩️',
        title: 'Manga',
        desc: 'Style anime japonais expressif',
    },
    {
        id: '3d',
        icon: '🧊',
        title: '3D Cartoon',
        desc: 'Coloré, fun et moderne',
    },
    {
        id: 'cyberpunk',
        icon: '🌆',
        title: 'Cyberpunk',
        desc: 'Futuriste, néon et high-tech',
    },
];

export default function StylePicker({ selected, onSelect }: Props) {
    return (
        <div>
            <h2 className="onboarding-title">Choisis l&apos;univers visuel</h2>
            <p className="onboarding-subtitle">Quel style pour ton IA ? Cela définira son avatar et son ambiance.</p>

            <div className="selection-grid">
                {STYLES.map((style) => (
                    <div
                        key={style.id}
                        className={`selection-card ${selected === style.id ? 'selected' : ''}`}
                        onClick={() => onSelect(style.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => e.key === 'Enter' && onSelect(style.id)}
                    >
                        <span className="card-icon">{style.icon}</span>
                        <div className="card-title">{style.title}</div>
                        <div className="card-desc">{style.desc}</div>
                    </div>
                ))}
            </div>
        </div>
    );
}

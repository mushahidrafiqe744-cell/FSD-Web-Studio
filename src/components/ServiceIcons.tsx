'use client';

import React from 'react';
import {
  Cpu,
  Globe,
  LayoutTemplate,
  MessageSquare,
  Palette,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Smartphone,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import type { ServiceIconName, WhyChooseIconName } from '../types';

export const ServiceIcon: React.FC<{ name: ServiceIconName; className?: string }> = ({
  name,
  className = 'w-5 h-5',
}) => {
  switch (name) {
    case 'Globe':
      return <Globe className={className} aria-hidden="true" />;
    case 'ShoppingBag':
      return <ShoppingBag className={className} aria-hidden="true" />;
    case 'Palette':
      return <Palette className={className} aria-hidden="true" />;
    case 'Cpu':
      return <Cpu className={className} aria-hidden="true" />;
    case 'LayoutTemplate':
      return <LayoutTemplate className={className} aria-hidden="true" />;
    case 'Search':
      return <Search className={className} aria-hidden="true" />;
    case 'RefreshCw':
      return <RefreshCw className={className} aria-hidden="true" />;
    case 'ShieldCheck':
      return <ShieldCheck className={className} aria-hidden="true" />;
  }
};

export const WhyChooseIcon: React.FC<{ name: WhyChooseIconName; className?: string }> = ({
  name,
  className = 'w-5 h-5',
}) => {
  switch (name) {
    case 'Sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'Smartphone':
      return <Smartphone className={className} aria-hidden="true" />;
    case 'Zap':
      return <Zap className={className} aria-hidden="true" />;
    case 'Users':
      return <Users className={className} aria-hidden="true" />;
    case 'MessageSquare':
      return <MessageSquare className={className} aria-hidden="true" />;
    case 'Sliders':
      return <Sliders className={className} aria-hidden="true" />;
  }
};

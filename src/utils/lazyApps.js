import { lazy } from 'react';

const lazyNamed = (loader, name) => lazy(() => loader().then((m) => ({ default: m[name] })));

export const Browser = lazyNamed(() => import('../components/apps/Browser'), 'Browser');
export const MusicPlayer = lazyNamed(() => import('../components/apps/MusicPlayer'), 'MusicPlayer');
export const VideoPlayer = lazyNamed(() => import('../components/apps/VideoPlayer'), 'VideoPlayer');
export const PDFViewer = lazyNamed(() => import('../components/apps/PDFViewer'), 'PDFViewer');
export const AboutMe = lazyNamed(() => import('../components/apps/AboutMe'), 'AboutMe');
export const GamesExplorer = lazyNamed(() => import('../components/apps/GamesExplorer'), 'GamesExplorer');
export const ControlPanel = lazyNamed(() => import('../components/apps/ControlPanel'), 'ControlPanel');
export const Notepad = lazyNamed(() => import('../components/apps/Notepad'), 'Notepad');
export const FileExplorer = lazyNamed(() => import('../components/apps/FileExplorer'), 'FileExplorer');
export const Projects = lazyNamed(() => import('../components/apps/Projects'), 'Projects');
export const Calculator = lazyNamed(() => import('../components/apps/Calculator'), 'Calculator');
export const Terminal = lazyNamed(() => import('../components/apps/Terminal'), 'Terminal');
export const Paint = lazyNamed(() => import('../components/apps/Paint'), 'Paint');
export const MSGMain = lazyNamed(() => import('../components/apps/MSGMain'), 'MSGMain');
export const MSGConversation = lazyNamed(() => import('../components/apps/MSGConversation'), 'MSGConversation');
export const Minesweeper = lazyNamed(() => import('../components/apps/Minesweeper'), 'Minesweeper');
export const Solitaire = lazyNamed(() => import('../components/apps/Solitaire'), 'Solitaire');
export const ChessTitans = lazyNamed(() => import('../components/apps/ChessTitans'), 'ChessTitans');
export const Checkers = lazyNamed(() => import('../components/apps/Checkers'), 'Checkers');
export const ImageViewer = lazyNamed(() => import('../components/apps/ImageViewer'), 'ImageViewer');
export const FsocietyPage = lazyNamed(() => import('../components/apps/FsocietyPage'), 'FsocietyPage');

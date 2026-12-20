import { useTranslation } from 'react-i18next';

export const TreeStage5 = ({ className }: { className?: string }) => {
    const { t } = useTranslation();
    return (
        <svg width='260' height='260' viewBox='0 0 320 320' role='img' aria-label={t('shared.brand.treeStage5')} className={className}>
            <ellipse cx='160' cy='293' rx='122' ry='13' className='fill-tree-ground' />
            <path
                d='M136 290 C142 252 146 216 148 176 L172 176 C174 216 178 252 184 290 Z'
                strokeWidth='4'
                strokeLinejoin='round'
                className='fill-tree-trunk stroke-tree-outline'
            />
            <g fill='none' strokeWidth='2.5' strokeLinecap='round' className='stroke-tree-bark'>
                <path d='M152 266 C151 248 153 234 155 220' />
                <path d='M166 258 C167 244 167 232 165 218' />
                <path d='M174 270 C174 260 173 252 172 246' />
            </g>
            <ellipse cx='160' cy='240' rx='4' ry='6' className='fill-tree-bark' />
            <g strokeWidth='8' className='fill-tree-outline stroke-tree-outline'>
                <circle cx='160' cy='112' r='62' />
                <circle cx='106' cy='136' r='44' />
                <circle cx='214' cy='136' r='44' />
                <circle cx='124' cy='84' r='40' />
                <circle cx='196' cy='82' r='40' />
                <circle cx='160' cy='62' r='40' />
                <circle cx='160' cy='162' r='40' />
                <circle cx='118' cy='170' r='34' />
                <circle cx='202' cy='170' r='34' />
            </g>
            <g className='fill-tree-leaf'>
                <circle cx='160' cy='112' r='62' />
                <circle cx='106' cy='136' r='44' />
                <circle cx='214' cy='136' r='44' />
                <circle cx='124' cy='84' r='40' />
                <circle cx='196' cy='82' r='40' />
                <circle cx='160' cy='62' r='40' />
                <circle cx='160' cy='162' r='40' />
                <circle cx='118' cy='170' r='34' />
                <circle cx='202' cy='170' r='34' />
            </g>
            <g className='fill-tree-leaf-shade'>
                <circle cx='126' cy='176' r='22' />
                <circle cx='194' cy='176' r='22' />
                <circle cx='160' cy='180' r='20' />
                <circle cx='98' cy='150' r='16' />
                <circle cx='222' cy='150' r='16' />
            </g>
            <g className='fill-tree-leaf-highlight'>
                <circle cx='126' cy='72' r='14' />
                <circle cx='158' cy='48' r='10' />
                <circle cx='194' cy='70' r='9' />
                <circle cx='100' cy='122' r='8' />
            </g>
            <g fill='none' strokeWidth='2.5' strokeLinecap='round' className='stroke-tree-leaf-vein'>
                <path d='M136 120 q6 -6 12 0' />
                <path d='M184 126 q6 -6 12 0' />
                <path d='M150 146 q6 -6 12 0' />
                <path d='M112 100 q6 -6 12 0' />
                <path d='M206 102 q6 -6 12 0' />
                <path d='M170 92 q6 -6 12 0' />
            </g>
            <g transform='translate(110 132) scale(0.9)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(150 98) scale(1.1)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(196 112) scale(1.1)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(216 152) scale(0.9)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(132 166) scale(1.1)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(178 172) scale(1.1)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(178 66) scale(0.9)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(94 160) scale(1.1)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(128 70) scale(1.1)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(160 140) scale(0.9)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(206 86) scale(1.1)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(118 104) scale(1.1)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(146 180) scale(0.9)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(190 146) scale(1.1)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(160 58) scale(1.1)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <g transform='translate(100 186) scale(0.9)' strokeWidth='1.2' className='stroke-tree-outline'>
                <circle cx='0' cy='-5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-3' cy='4' r='4.2' className='fill-tree-blossom-light' />
                <circle cx='-4.8' cy='-1.5' r='4.2' className='fill-tree-blossom-light' />
                <circle r='2.6' stroke='none' className='fill-tree-blossom' />
                <circle r='1.2' stroke='none' className='fill-tree-blossom-center' />
            </g>
            <path
                d='M90 290 C104 264 134 256 160 256 C186 256 216 264 230 290 Z'
                strokeWidth='4'
                strokeLinejoin='round'
                className='fill-tree-soil stroke-tree-outline'
            />
            <g className='fill-tree-soil-dark'>
                <circle cx='124' cy='276' r='3.5' />
                <circle cx='192' cy='270' r='3' />
                <circle cx='150' cy='283' r='2.5' />
                <circle cx='206' cy='283' r='2.5' />
                <circle cx='168' cy='268' r='2.5' />
            </g>
            <ellipse cx='178' cy='281' rx='6' ry='3.5' className='fill-tree-pebble' />
            <ellipse cx='112' cy='285' rx='4' ry='2.5' className='fill-tree-pebble' />
        </svg>
    );
};

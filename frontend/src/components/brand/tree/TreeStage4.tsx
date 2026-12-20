import { useTranslation } from 'react-i18next';

export const TreeStage4 = ({ className }: { className?: string }) => {
    const { t } = useTranslation();
    return (
        <svg width='260' height='260' viewBox='0 0 320 320' role='img' aria-label={t('shared.brand.treeStage4')} className={className}>
            <ellipse cx='160' cy='293' rx='118' ry='13' className='fill-tree-ground' />
            <g fill='none' strokeLinecap='round' className='stroke-tree-outline'>
                <path d='M156 216 C140 202 122 190 102 172' strokeWidth='15' />
                <path d='M124 192 C116 178 112 164 114 150' strokeWidth='11' />
                <path d='M164 198 C180 184 196 174 216 160' strokeWidth='15' />
                <path d='M196 174 C204 162 206 150 204 136' strokeWidth='11' />
                <path d='M160 172 C160 150 158 132 160 112' strokeWidth='13' />
            </g>
            <path
                d='M146 290 C150 252 152 214 154 170 L166 170 C168 214 170 252 174 290 Z'
                strokeWidth='4'
                strokeLinejoin='round'
                className='fill-tree-trunk stroke-tree-outline'
            />
            <g fill='none' strokeLinecap='round' className='stroke-tree-trunk'>
                <path d='M156 216 C140 202 122 190 102 172' strokeWidth='8' />
                <path d='M124 192 C116 178 112 164 114 150' strokeWidth='5' />
                <path d='M164 198 C180 184 196 174 216 160' strokeWidth='8' />
                <path d='M196 174 C204 162 206 150 204 136' strokeWidth='5' />
                <path d='M160 172 C160 150 158 132 160 112' strokeWidth='6' />
            </g>
            <g fill='none' strokeWidth='2.5' strokeLinecap='round' className='stroke-tree-bark'>
                <path d='M157 262 C156 246 157 234 159 222' />
                <path d='M165 248 C166 238 166 230 165 222' />
            </g>
            <ellipse cx='161' cy='236' rx='3.5' ry='5' className='fill-tree-bark' />
            <g strokeWidth='3' strokeLinejoin='round' className='stroke-tree-outline'>
                <g transform='translate(102 172) rotate(-150)'>
                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf' />
                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                </g>
                <g transform='translate(102 172) rotate(165)'>
                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf-light' />
                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                </g>
                <g transform='translate(102 172) rotate(-115)'>
                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf' />
                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                </g>
                <g transform='translate(114 150) rotate(-95)'>
                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf-light' />
                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                </g>
                <g transform='translate(114 150) rotate(-140)'>
                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf' />
                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                </g>
                <g transform='translate(216 160) rotate(-30)'>
                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf' />
                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                </g>
                <g transform='translate(216 160) rotate(15)'>
                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf-light' />
                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                </g>
                <g transform='translate(204 136) rotate(-60)'>
                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf-light' />
                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                </g>
                <g transform='translate(204 136) rotate(-100)'>
                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf' />
                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                </g>
                <g transform='translate(160 112) rotate(-90)'>
                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf' />
                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                </g>
                <g transform='translate(160 112) rotate(-135)'>
                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf-light' />
                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                </g>
                <g transform='translate(160 112) rotate(-45)'>
                    <path d='M0 0 C10 -15 30 -15 38 0 C30 15 10 15 0 0 Z' className='fill-tree-leaf-light' />
                    <path d='M5 0 H31' fill='none' strokeWidth='2' strokeLinecap='round' className='stroke-tree-leaf-vein' />
                </g>
                <g transform='translate(159 146) rotate(-15)'>
                    <path d='M0 0 C8 -12 24 -12 30 0 C24 12 8 12 0 0 Z' className='fill-tree-leaf' />
                </g>
                <g transform='translate(140 202) rotate(-165)'>
                    <path d='M0 0 C8 -12 24 -12 30 0 C24 12 8 12 0 0 Z' className='fill-tree-leaf-light' />
                </g>
                <g transform='translate(182 184) rotate(-20)'>
                    <path d='M0 0 C8 -12 24 -12 30 0 C24 12 8 12 0 0 Z' className='fill-tree-leaf' />
                </g>
            </g>
            <path
                d='M98 290 C110 264 136 256 160 256 C184 256 210 264 222 290 Z'
                strokeWidth='4'
                strokeLinejoin='round'
                className='fill-tree-soil stroke-tree-outline'
            />
            <g className='fill-tree-soil-dark'>
                <circle cx='130' cy='276' r='3.5' />
                <circle cx='186' cy='270' r='3' />
                <circle cx='152' cy='282' r='2.5' />
                <circle cx='200' cy='283' r='2.5' />
            </g>
            <ellipse cx='172' cy='281' rx='6' ry='3.5' className='fill-tree-pebble' />
            <ellipse cx='117' cy='285' rx='4' ry='2.5' className='fill-tree-pebble' />
        </svg>
    );
};

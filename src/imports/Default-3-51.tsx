function Frame1() {
  return (
    <div className="content-stretch flex flex-col h-[77px] items-center relative shrink-0">
      <div className="flex flex-col font-['Bitcount_Prop_Single:Light',sans-serif] font-[356] h-[82px] justify-center leading-[0] not-italic relative shrink-0 text-[0px] text-black text-center tracking-[2.16px] w-[296px]" style={{ fontVariationSettings: "'ELXP' 0, 'ELSH' 0, 'CRSV' 0" }}>
        <p className="mb-0 text-[54px]">
          <span className="leading-[0.8]">PI</span>
          <span className="leading-[0.8] text-[#d24343]">X</span>
          <span className="leading-[0.8]">EL</span>
        </p>
        <p className="leading-[0.8] text-[54px]">INVADERS</p>
      </div>
    </div>
  );
}

function Frame2() {
  return (
    <div className="content-stretch flex flex-col items-start pl-[10px] relative shrink-0">
      <Frame1 />
    </div>
  );
}

function Start() {
  return (
    <div className="relative rounded-[52px] shrink-0" data-name="Start" style={{ backgroundImage: "url('data:image/svg+xml;utf8,<svg viewBox=\\'0 0 105 42\\' xmlns=\\'http://www.w3.org/2000/svg\\' preserveAspectRatio=\\'none\\'><rect x=\\'0\\' y=\\'0\\' height=\\'100%\\' width=\\'100%\\' fill=\\'url(%23grad)\\' opacity=\\'0.12999999523162842\\'/><defs><radialGradient id=\\'grad\\' gradientUnits=\\'userSpaceOnUse\\' cx=\\'0\\' cy=\\'0\\' r=\\'10\\' gradientTransform=\\'matrix(3.5 1.6625 -4.1563 1.4 41.563 17.937)\\'><stop stop-color=\\'rgba(255,255,255,1)\\' offset=\\'0\\'/><stop stop-color=\\'rgba(255,255,255,0)\\' offset=\\'1\\'/></radialGradient></defs></svg>'), linear-gradient(rgb(42, 42, 42) 0%, rgb(0, 0, 0) 100%)" }}>
      <div className="content-stretch flex items-center justify-center overflow-clip px-[24px] py-[12px] relative rounded-[inherit]">
        <div className="flex flex-col font-['Inter:Semi_Bold',sans-serif] font-semibold justify-center leading-[0] not-italic relative shrink-0 text-[15px] text-white tracking-[1.95px] whitespace-nowrap">
          <p className="leading-[normal]">START</p>
        </div>
      </div>
      <div aria-hidden="true" className="absolute border border-solid border-white inset-0 pointer-events-none rounded-[52px] shadow-[0px_0px_20px_0px_rgba(0,0,0,0.2),0px_19px_18px_0px_rgba(0,0,0,0.1),0px_11px_13.8px_0px_rgba(0,0,0,0.12),0px_5px_8.4px_0px_rgba(0,0,0,0.16),0px_1px_3.5px_0px_rgba(0,0,0,0.25)]" />
    </div>
  );
}

function EnemyToBeAvoidedSlidingLeft() {
  return (
    <div className="absolute h-[238px] left-[258px] top-[-36px] w-[68px]" data-name="Enemy to be avoided sliding left">
      <svg className="absolute block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 68 238">
        <g id="Enemy to be avoided sliding left" opacity="0.02">
          <circle cx="51" cy="85" fill="var(--fill-0, black)" id="Ellipse 130" r="17" />
          <circle cx="51" cy="17" fill="var(--fill-0, black)" id="Ellipse 5" r="17" />
          <circle cx="17" cy="51" fill="var(--fill-0, black)" id="Ellipse 124" r="17" />
          <circle cx="17" cy="119" fill="var(--fill-0, black)" id="Ellipse 117" r="17" />
          <circle cx="51" cy="153" fill="var(--fill-0, black)" id="Ellipse 110" r="17" />
          <circle cx="17" cy="187" fill="var(--fill-0, black)" id="Ellipse 133" r="17" />
          <circle cx="51" cy="221" fill="var(--fill-0, black)" id="Ellipse 122" r="17" />
        </g>
      </svg>
    </div>
  );
}

function Frame() {
  return (
    <div className="-translate-x-1/2 -translate-y-1/2 absolute content-stretch flex flex-col gap-[16px] items-center left-[calc(50%+0.5px)] top-1/2">
      <Frame2 />
      <Start />
      <div className="flex flex-col font-['Inter:Medium',sans-serif] font-medium justify-center leading-[0] not-italic relative shrink-0 text-[#9e9e9e] text-[12px] tracking-[0.96px] whitespace-nowrap">
        <p className="leading-[normal]">Drag the slider to dodge</p>
      </div>
      <EnemyToBeAvoidedSlidingLeft />
    </div>
  );
}

export default function Default() {
  return (
    <div className="bg-gradient-to-b border border-[#f3f3f3] border-solid from-white overflow-clip relative rounded-[24px] shadow-[0px_162px_45px_0px_rgba(0,0,0,0),0px_104px_41px_0px_rgba(0,0,0,0.01),0px_58px_35px_0px_rgba(0,0,0,0.02),0px_26px_26px_0px_rgba(0,0,0,0.03),0px_6px_14px_0px_rgba(0,0,0,0.04)] size-full to-[#fafafa]" data-name="Default">
      <div className="absolute backdrop-blur-[15.65px] bg-[rgba(255,255,255,0.4)] h-[210px] left-[-1px] top-[-1px] w-[341px]" data-name="Overlay" />
      <Frame />
    </div>
  );
}
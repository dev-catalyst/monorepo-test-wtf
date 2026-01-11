import React from 'react';

import WTFLogo from '../../assets/logo.webp';
import './styles.css';

const Header = ({
  balance,
  currencyCode = 'USD',
}: {
  balance: number | null;
  currencyCode: string | null;
}) => {
  return (
    <div className="balanceHeader">
      <img src={WTFLogo.src} alt="" width={'50px'} />
      <div className="balanceContent">
        <svg
          className="walletIcon"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
          <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
          <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
        </svg>
        <span className="balanceAmount">
          {balance?.toFixed(2) || '0.00'} {currencyCode || 'USD'}
        </span>
      </div>
    </div>
  );
};

export default Header;

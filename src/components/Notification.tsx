import { useTranslation } from 'react-i18next';

interface NotificationProps {
  show: boolean;
  message: string;
  onClose: () => void;
}

export const Notification = ({ show, message, onClose }: NotificationProps) => {
  const { t } = useTranslation();
  return (
    <div
      className={`fixed top-16 right-4 z-50 transition-all duration-300 ease-out transform ${
        show ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="bg-base-100 border border-base-300 rounded-lg shadow-lg p-4 min-w-[300px] max-w-md">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                message.includes('失败') ? 'bg-error text-error-content' : 'bg-success text-success-content'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d={message.includes('失败') ? "M6 18L18 6M6 6l12 12" : "M5 13l4 4L19 7"}
                />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-base-content">
                {message.includes('失败') ? t('notification.failure') : t('notification.success')}
              </p>
              <p className="text-xs text-base-content/70 mt-0.5">{message}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-ghost btn-xs btn-circle -mr-2 -mt-2 text-base-content/60 hover:text-base-content"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};
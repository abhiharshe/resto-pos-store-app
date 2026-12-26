import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import 'remixicon/fonts/remixicon.css';
import App from './App.tsx';

import { Provider } from 'react-redux';
import { store } from './app/store';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

import InternetConnectionChecker from './components/common/InternetConnectionChecker.tsx';
import { AssetProvider } from './context/AssetContext';
import { MotionConfig } from 'motion/react';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: 1,
            refetchOnWindowFocus: false,
        },
    },
});

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Provider store={store}>
            <QueryClientProvider client={queryClient} >
                <InternetConnectionChecker>
                    <AssetProvider>
                        {/* Honour prefers-reduced-motion for every motion/react animation */}
                        <MotionConfig reducedMotion="user">
                            <App />
                        </MotionConfig>
                    </AssetProvider>
                </InternetConnectionChecker>
                <ReactQueryDevtools initialIsOpen={false} buttonPosition='bottom-left' />
            </QueryClientProvider>
        </Provider>
    </StrictMode>,
)
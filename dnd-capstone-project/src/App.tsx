// App.tsx
// —— React Component Imports —— //
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { lazy, Suspense } from 'react';

// —— Page Imports —— // 
// import '@/App.css'
import LoginForm from '@/components/LoginForm/LoginForm'
// import BookContainer from '@/components/BookContainer/BookContainer'
import { SignedInRoute, SignedOutRoute } from '@/hooks/RouteSessionLocks';
import { UserDataProvider } from './context/UserDataContext';



/** Loads the book (and all the D&D data it uses) only once someone is signed in. */
function loadBookContainer() {
    return import('@/components/BookContainer/BookContainer');
}



const BookContainer = lazy(loadBookContainer);

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>

                <Routes>
                    <Route element={<SignedOutRoute />}>
                        <Route path='/' element={<LoginForm />} />
                    </Route>

                    <Route element={<SignedInRoute />}>
                        <Route path='/home' element={

                            <Suspense fallback={<div>Loading Website!</div>}>
                                <UserDataProvider>
                                    <BookContainer />
                                </UserDataProvider>
                            </Suspense>

                            }
                        /> 
                    </Route>

                    {/* Any path that isn't a page goes back to the start. 
                        The guards above then pick sign in or Load Characters. */}
                    <Route path='*' element={
                        <Navigate to='/' replace />
                    } />

                </Routes>

            </BrowserRouter>
        </AuthProvider>
    )
};

export default App;
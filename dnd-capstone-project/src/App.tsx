// App.tsx
// —— React Component Imports —— //
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// —— Page Imports —— // 
// import '@/App.css'
import LoginForm from '@/components/LoginForm/LoginForm'
import BookContainer from '@/components/BookContainer/BookContainer'
import { SignedInRoute, SignedOutRoute } from '@/hooks/RouteSessionLocks';
import { UserDataProvider } from './context/UserDataContext';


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
                                <UserDataProvider>
                                    <BookContainer />
                                </UserDataProvider>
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
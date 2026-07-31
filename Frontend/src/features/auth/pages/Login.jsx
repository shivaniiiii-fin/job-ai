import React,{useState} from 'react'
import "../auth.form.scss"
import { useNavigate, Link } from 'react-router-dom' //useNavigate() is used for programmatic navigation.
import {useAuth} from '../hooks/useAuth'

const Login = () => {

    const {loading,handleLogin} = useAuth()
    const navigate = useNavigate()

    const [email,setEmail] =useState("")
    const [password,setPassword] =useState("")
    

    const handleSubmit = async (e) => {
        e.preventDefault()
        const success = await handleLogin({email: email.trim(), password: password.trim()})

        if (success) {
            navigate('/')
        }
    }

    if(loading){
        return (<main><h1>Loading...</h1></main>)
    }

    return (
        <main>
            <div className="form-container">
                <h1>Login</h1>

                <form onSubmit={handleSubmit} >
                    <div className="input-group">
                        <label htmlFor="email">Email</label>
                        <input
                          value={email}
                          onChange={(e)=>{setEmail(e.target.value)}}
                          type="email" id="email" name='email' placeholder='Enter email address'/>
                    </div>
                    <div className="input-group">
                        <label htmlFor="password">Password</label>
                        <input 
                          value={password}
                          onChange={(e)=>{setPassword(e.target.value)}}
                          type="password" id="password" name='password' placeholder='Enter password'/>
                    </div>

                    <button className='button primary-button' >Login</button>
                 </form>

                 <p>Don't have an account? <Link to={"/register"}>Register</Link></p>
            </div>
        </main>
    )
}

export default Login
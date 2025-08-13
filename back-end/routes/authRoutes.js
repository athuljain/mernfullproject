const express=require("express")
const bcrypt=require("bcryptjs")
const nodemailer=require("nodemailer")
const User=require('../models/User')

const router=express.Router()


//nodemailer setup

const transporter=nodemailer.createTransport({
    service:"gmail",
    auth:{
        user:process.env.EMAIL_USER,
        pass:process.env.EMAIL_PASS
    }
})


router.post('/register',async(req,res)=>{
    try{
        const {name,email,password}=req.body

        const existingUser=await User.findOne({email})

        if(existingUser) return res.status(400).json({message :"email already registered"})

            const hashedPassword=await bcrypt.hash(password,10)
            const otp=Math.floor(100000 + Math.random()* 900000).toString() //6 digit otp

    const newUser=new User({
        name,email,password:hashedPassword,otp,otpExpires:Date.now()+ 10* 60 * 1000 // 10 minutes
    })

await newUser.save()

//send otp

await transporter.sendMail({
    from:process.env.EMAIL_USER,
    to:email,
    subject:"Email Verification OTP",
    text:`Your OTP is : ${otp}`
})

res.json({message:"registraion Successful . Check your email for otp"})
    }catch(error){
        res.status(500).json({message:"server error"})
    }

    })


    //verify OTP

    router.post('/verify-otp',async(req,res)=>{
        try{
            const {email,otp}=req.body;

            const user= await User.findOne({email})
            if(!user) return res.status(400).json({message:"User not found"})
                if(user.isVerified) return res.status(400).json({message:"user Already verified"})
                    if(user.otp !== otp || Date.now()> user.otpExpires){
                        return res.status(400).json({message:"Invalid or expired OTP"})
                    }

                    user.isVerified=true;
                    user.otp=undefined;
                    user.otpExpires=undefined

                    await user.save()

                    res.json({message:"Email verified successfully"})

        }catch(error){
            res.status(500).json({message:"Server Error",error})
        }
    })
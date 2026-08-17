import userModel from "../models/user.model.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import config from "../config/config.js";
import { publishToQueue } from "../broker/rabbit.js";

export const register = async ( req, res) => {

    const { email, password, fullname: { firstName, lastName } } = req.body;

    const isUserAlreadyExist = await userModel.findOne({ email });

    if (isUserAlreadyExist) {
        return res.status(400).json({ message: "User already exists" })
    }

    const hash = await bcrypt.hash(password, 10);

    const user = await userModel.create({
        email,
        password: hash,
        fullname: {
            firstName,
            lastName
        }
    })

    const token = jwt.sign({
        id: user._id,
        role: user.role,
    }, config.JWT_SECRET, { expiresIn: "2d" })

    await publishToQueue("user_created", {
        id: user._id,
        email: user.email,
        fullname: user.fullname,
        role: user.role
    })

    res.cookie("token", token);

    res.status(201).json({
        message: 'User created successfully',
        user: {
            id: user._id,
            email: user.email,
            fullname: user.fullname,
            role: user.role
        }
    })
}

export const login = async ( req, res ) => {
    const { email, password } =  req.body;

    const user = await userModel.findOne({ email })

    if(!user) {
        return res.status(400).json({ message: 'Invalid email or password' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if(!isPasswordValidpass){
        return res.status(400).json({ message: "Invalid email or password"});
    }

    const token = jwt.sign({
        id: user._id,
        role: user.role
    }, config.JWT_SECRET, { expiresIn: "2d"})

    res.cookie("token", token)
}

export const googleAuthCallback = async (req, res) => {

    const user = req.user;

    const isUserAlreadyExist = await userModel.findOne({
        $or: [
            { email: user.emails[ 0 ].value },
            { googleId: user.id }
        ]
    })

    if (isUserAlreadyExist) {
        const token = jwt.sign({
            id: isUserAlreadyExist._id,
            role: isUserAlreadyExist.role
        }, config.JWT_SECRET, { expiresIn: "2d" })

        res.cookie("token", token);

        return res.redirect('http://localhost:5173')  //Redirect to your frontend URL
    }

    const newUser = await userModel.create({
        googleId: user.id,
        email: user.emails[ 0 ].value,
        fullname: {
            firstName: user.name.givenName,
            lastName: user.name.familyName
        }
    })

    await publishToQueue("user_created", {
        id: newUser._id,
        email: newUser.email,
        fullname: newUser.fullname,
        role: newUser.role
    })

    const token = jwt.sign({
        id: newUser._id,
        role: newUser.role
    }, config.JWT_SECRET, { expiresIn: "2d"})

    res.cookie("token", token);

    res.redirect('http://localhost:5173')  //Redirect to your frontend URL
}
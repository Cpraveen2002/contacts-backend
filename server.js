const express = require('express')
const mongoose = require('mongoose')
const bcrypt = require('bcrypt')
const cookie = require('cookie-parser')
const jwt = require('jsonwebtoken')
const app = express()
app.use(express.json())
app.use(cookie())
const PORT = 5000
mongoose.connect('mongodb+srv://mpraveenck:madhu333@cluster0.yi46gq8.mongodb.net/contacts-backend?retryWrites=true&w=majority&appName=Cluster0')
.then(()=>{
    console.log("MongoDb Connected")
})
.catch((error)=>{
  console.log(error)
})
const userSchema = mongoose.Schema({
    user:{
        type:String,
        required:[true,'User is required']
    },
    password:{
        type:String,
        required:[true,'Password is required']
    }
},
{timestamps:true,});
const userCollection = mongoose.model("users",userSchema);
const contactSchema = mongoose.Schema({
    userID:{
         type:mongoose.Schema.Types.ObjectId,
         ref:'users'
    },
    name:{
        type:String,
        required:[true,'user name is required']
    },
    email:{
        type:String,
        required:[true,'Email is required']
    },
    phonenumber:{
        type:String,
        required:[true,'Phone number is required']
    }
});
const contactCollection = mongoose.model('contacts',contactSchema);
app.get('/contacts',async(req,res)=>{
    const{token}=req.cookies;
	if(!token){
		res.status(400)
		throw new Error('invalid request')
	}
	const contacts = await contactCollection.find().populate('userID');
	res.status(200).json(contacts)
})
app.get('/login',async (req,res)=>{
    const{user,password} = req.body;
    const userDetails = await userCollection.findOne({user});
    // console.log(userDetails)
    if(!userDetails){
        res.status(404)
        throw new Error('User not found')
    }
    if(!bcrypt.compareSync(password,userDetails.password)){
        console.log(password,userDetails.password)
        res.status(400)
        throw new Error('Incorrect password')
    }
    const jwtToken = jwt.sign({token:userDetails},"salt")
    res.cookie('token',jwtToken)
    // console.log(token)
    res.status(200).json('Successfully logined');
})
app.post('/register',async(req,res)=>{
    const{user,password} = req.body;
    if(!user || !password){
        res.status(400)
        throw new Error("All fields are mandatory")  
    }
    const userDetail = await userCollection.findOne({user});
    if(userDetail){
        res.status(400)
        throw new Error('User already existed')
    }
    const hashPassword = bcrypt.hashSync(password,10)
    const users = await userCollection.create({
        user,
        password:hashPassword
    });
    res.status(201).json(users)
})
 app.get('/contact/:id',async(req,res)=>{
	  const{id}= req.params;
          const{token}=req.cookies
        //   console.log(token)
          if(!token){
            res.status(400)
            throw new Error('Please login')
          }
        //   res.status(200).json('cookie received')'
        const contacts = await contactCollection.find({userID:id}).populate('userID');
        //  console.log(detail)
         res.status(200).json(contacts)
 })
 app.put('/contact/:id',async(req,res)=>{
        const{id} = req.params;
        const{token} = req.cookies;
		const{name,email,phonenumber}=req.body;
		if(!token){
			res.status(400)
			throw new Error('Please login')
		}
		const details= jwt.verify(token,"salt");
		console.log(details.token._id)
	    const contact = await contactCollection.findById(id);
		console.log(contact.userID._id.toString())
		if(!contact){
			res.status(404)
			throw new Error('contact not found')
		}
		console.log(contact.userID._id.toString() == details.token._id.toString())
		const contactOwnerId = contact.userID._id?contact.userID._id.toString():contact.userID.toString();
		const tokenID = details.token._id.toString();
		console.log(tokenID, contactOwnerId)
		if(contact && tokenID != contactOwnerId){
			res.status(403)
			throw new Error("you are not allowed to do this")
		}
		const updatedContact = await contactCollection.findByIdAndUpdate(id,{
            name,
			email,
			phonenumber,
		},{new:true})
		res.status(200).json(updatedContact)
 })
 app.delete('/contact/:id',async(req,res)=>{
	const{token} = req.cookies;
	const{id}=req.params;
	if(!token){
		res.status(400)
		throw new Error('Invalid Request')
	}
    const details = jwt.verify(token,"salt");
	const contactDetail = await contactCollection.findById(id);
	if(contactDetail && contactDetail.userID._id != details.token._id){
		res.status(400)
		throw new Error('You are not authorized to delete this contact')
	}
	const deletedContact = await contactCollection.findByIdAndDelete(id);
	res.status(200).json(deletedContact)
 })
 app.post('/contacts',async(req,res)=>{
    const {token} = req.cookies;
    if(!token){
        res.status(400)
        throw new Error('Invalid request')
    }
    const detail = jwt.verify(token,"salt");
    // console.log(detail);
    const{name,email,phonenumber}= req.body;
    const contactDetail = await contactCollection.findOne({email});
	// console.log(contactDetail && contactDetail.userID._id == detail.token._id)
    if(contactDetail && contactDetail.userID._id == detail.token._id){
        res.status(400)
        throw new Error(`contact with email:${email} already existed`)
    }
    const contact= await contactCollection.create({
        userID:detail.token._id,
        name,
        email,
        phonenumber
    })
    res.status(201).json(contact);
 })
//  app.use((error,req,res,next)=>{
//  })
 app.get('/logout',async(req,res)=>{
    //  req.cookies.clear;
    res.clearCookie('token')         
    //  console.log(req.cookies)
     res.status(200).send('cookie cleared')
 })
app.listen(PORT,()=>{
    console.log("Listening at port number",PORT)
})
console.log("I am running")